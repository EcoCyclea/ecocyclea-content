#!/usr/bin/env node
/**
 * verify-published.mjs — smoke check POST-PUBLICATION (job `publish` de content.yml).
 *
 * Vérifie, depuis le CDN public, que le manifeste publié est signé par la clé
 * attendue ET que CHAQUE fichier qu'il référence répond HTTP 200 avec un sha256
 * conforme au payload signé. C'est le garde-fou qui aurait détecté l'incident
 * du 2026-12-27 : manifeste signé référençant un objet jamais uploadé (404).
 *
 * Usage : node tools/verify-published.mjs [locale]
 * Env   : CDN_BASE_URL (défaut pub-…r2.dev), FEED_PUBLIC_KEY_HEX ou
 *         dist/feed-public-key.hex (build signé) comme clé de vérification.
 * Exit  : 0 si tout est conforme, 1 sinon (échec du job → alerte immédiate).
 */
import { createPublicKey, verify as cryptoVerify, createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { canonicalize } from './lib/canonical.mjs';
import { CDN_BASE_URL, DIST_DIR, DEFAULT_LOCALE } from './lib/repo.mjs';

const locale = process.argv[2] || DEFAULT_LOCALE;

let pubHex = process.env.FEED_PUBLIC_KEY_HEX;
if (!pubHex) {
  const keyFile = path.join(DIST_DIR, 'feed-public-key.hex');
  if (existsSync(keyFile)) pubHex = readFileSync(keyFile, 'utf8').trim();
}
if (!pubHex) {
  console.error('❌ FEED_PUBLIC_KEY_HEX requis (ou dist/feed-public-key.hex présent)');
  process.exit(1);
}
const prefix = Buffer.from('302a300506032b6570032100', 'hex');
const pubKey = createPublicKey({
  key: Buffer.concat([prefix, Buffer.from(pubHex, 'hex')]),
  format: 'der',
  type: 'spki',
});

const manifestUrl = `${CDN_BASE_URL}/feeds/${locale}/latest/manifest.${locale}.json`;
console.log(`🔎 Manifeste publié : ${manifestUrl}`);

const res = await fetch(manifestUrl);
if (!res.ok) {
  console.error(`❌ Manifeste inaccessible: HTTP ${res.status}`);
  process.exit(1);
}
const manifest = await res.json();

const okSig = cryptoVerify(
  null,
  Buffer.from(canonicalize(manifest.payload), 'utf8'),
  pubKey,
  Buffer.from(manifest.signature, 'hex'),
);
if (!okSig) {
  console.error('❌ Signature du manifeste publié INVALIDE');
  process.exit(1);
}
console.log(`✅ Signature Ed25519 valide (version ${manifest.version})`);

let allOk = true;
for (const [name, ref] of Object.entries(manifest.payload.files)) {
  try {
    const r = await fetch(ref.url);
    if (!r.ok) {
      console.error(`❌ ${name}: HTTP ${r.status} — objet absent/non publié (${ref.url})`);
      allOk = false;
      continue;
    }
    const buf = Buffer.from(await r.arrayBuffer());
    const sha = createHash('sha256').update(buf).digest('hex');
    if (sha !== ref.sha256) {
      console.error(`❌ ${name}: sha256 non conforme (attendu ${ref.sha256}, reçu ${sha})`);
      allOk = false;
    } else {
      console.log(`✅ ${name}: HTTP 200, sha256 OK`);
    }
  } catch (err) {
    console.error(`❌ ${name}: requête échouée — ${err.message}`);
    allOk = false;
  }
}

if (!allOk) {
  console.error('❌ SMOKE CHECK ÉCHOUÉ : le manifeste publié référence des objets manquants ou altérés.');
  process.exit(1);
}
console.log(`✅ Smoke check OK : ${Object.keys(manifest.payload.files).length} fichier(s) conforme(s) pour ${locale}.`);
