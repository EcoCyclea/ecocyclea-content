#!/usr/bin/env node
/**
 * build-feed.mjs — construit les flux signés, un par langue supportée :
 *   dist/manifest.<locale>.json     (payload + signature Ed25519 détachée)
 *   dist/articles.<locale>.json      (articles publiés, readingMinutes auto)
 *   dist/brands.<locale>.json
 *   dist/screening-schedule.fr-FR.json  (donnée PAYS : uniquement pour la locale par défaut)
 *   dist/versions/<version>/…       (copie horodatée pour rollback)
 *
 * Multi-langue : pour chaque locale de SUPPORTED_LOCALES (tools/lib/repo.mjs),
 * les articles viennent de content/health/ (locale par défaut) fusionnées avec
 * content/translations/<lang>/ (traductions, même id/slug). Un article publié
 * sans traduction est repris en repli dans la langue par défaut (warning).
 * Les marques et le calendrier de dépistage restent des données pays (fr-FR).
 *
 * Signature : Ed25519 sur le JSON canonique du payload {version, files:{…url,sha256}}.
 * Clé privée : env FEED_SIGNING_PRIVATE_KEY (PKCS8 PEM, secret CI).
 * Sur les PR (sans secret) : DEV_EPHEMERAL_KEY=1 génère une clé éphémère (test du pipeline uniquement).
 *
 * Upload (CI, branche main) : tools/ + workflow → s3://$S3_BUCKET/feeds/<locale>/latest/…
 * et …/versions/<version>/… (voir .github/workflows/content.yml).
 */
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync, readdirSync, statSync, copyFileSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { validateAll } from './validate.mjs';
import { parseArticleFile, computeReadingMinutes } from './lib/frontmatter.mjs';
import { canonicalize } from './lib/canonical.mjs';
import { signPayload, publicKeyHexFromPrivate, generateEphemeralKeyPair } from './lib/sig.mjs';
import {
  REPO_ROOT as ROOT,
  CONTENT_DIR,
  DIST_DIR,
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  TRANSLATIONS_DIR,
  RUBRIC_VERSION,
  feedUrl,
} from './lib/repo.mjs';

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

/** Articles fr (locale par défaut) publiés, au format du flux. */
function collectArticlesDefaultLocale() {
  const articles = [];
  for (const file of walk(path.join(CONTENT_DIR, 'health')).filter((f) => f.endsWith('.md'))) {
    const { data, body } = parseArticleFile(file);
    if (data.status !== 'published') continue; // draft/retracted exclus du flux
    articles.push({
      id: data.id,
      slug: data.slug,
      category: data.category,
      title: data.title,
      summary: data.summary,
      readingMinutes: computeReadingMinutes(body), // toujours la valeur calculée
      body,
      tags: data.tags ?? [],
      spotlight: data.spotlight ?? false,
      links: data.links,
      validatedBy: data.validatedBy,
      validatedByTitle: data.validatedByTitle,
      validatedAt: data.validatedAt,
      publishedAt: data.publishedAt,
    });
  }
  return articles;
}

/** Traductions d'une langue : Map slug → { data, body } (content/translations/<lang>/). */
function loadTranslations(lang) {
  const dir = path.join(TRANSLATIONS_DIR, lang);
  const map = new Map();
  if (!existsSync(dir)) return map;
  for (const file of walk(dir).filter((f) => f.endsWith('.md'))) {
    const { data, body } = parseArticleFile(file);
    map.set(data.slug, { data, body });
  }
  return map;
}

/**
 * Articles d'une locale : fusion des articles publiés (locale par défaut) avec
 * leurs traductions. Sans traduction, l'article est repris tel quel (repli).
 */
function buildArticlesForLocale(locale, allDefaultArticles, publishedDefault) {
  if (locale === DEFAULT_LOCALE) return publishedDefault;
  const lang = locale.split('-')[0];
  const translations = loadTranslations(lang);
  const knownSlugs = new Set(allDefaultArticles.map((a) => a.slug));
  const out = [];
  for (const a of publishedDefault) {
    const t = translations.get(a.slug);
    if (t) {
      translations.delete(a.slug);
      out.push({
        ...a,
        title: t.data.title,
        summary: t.data.summary,
        tags: t.data.tags ?? [],
        links: t.data.links,
        body: t.body,
        readingMinutes: computeReadingMinutes(t.body),
      });
    } else {
      console.warn(`⚠️  ${locale}: pas de traduction pour '${a.slug}' — article fr-FR repris en repli`);
      out.push(a);
    }
  }
  for (const slug of translations.keys()) {
    if (!knownSlugs.has(slug)) console.warn(`⚠️  ${locale}: traduction '${slug}' sans article source — ignorée`);
  }
  return out;
}

function sortArticles(articles) {
  return articles.sort((a, b) => (a.spotlight === b.spotlight ? b.publishedAt.localeCompare(a.publishedAt) : a.spotlight ? -1 : 1));
}

function main() {
  // 1. Validation obligatoire avant tout build
  const { errors, warnings } = validateAll(ROOT);
  for (const w of warnings) console.warn(`⚠️  ${w}`);
  if (errors.length > 0) {
    console.error('❌ Build annulé : validation échouée :');
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  // Version = timestamp ISO sans les ':' (interdits dans les chemins d'artefacts CI
  // et dans les noms de fichiers Windows) : 2026-11-24T15-22-34.144Z
  const version = new Date().toISOString().replace(/:/g, '-');
  const generatedAt = new Date().toISOString();

  // 2. Articles de la locale par défaut (servent de base à toutes les langues)
  const allDefault = collectArticlesDefaultLocale();
  const publishedDefault = sortArticles(allDefault);

  const brandsDoc = JSON.parse(readFileSync(path.join(CONTENT_DIR, 'brands', `brands.${DEFAULT_LOCALE}.json`), 'utf8'));

  // Calendrier de dépistage : donnée PAYS, publié uniquement pour la locale par défaut
  // (screening/schedule.fr-FR.json, sign-off requis, voir validate.mjs)
  const scheduleDoc = JSON.parse(readFileSync(path.join(CONTENT_DIR, 'screening', `schedule.${DEFAULT_LOCALE}.json`), 'utf8'));
  const scheduleFeed =
    scheduleDoc.status === 'published'
      ? { version, locale: DEFAULT_LOCALE, generatedAt, schedule: scheduleDoc }
      : null;

  // 3. Construction + écriture d'un flux par langue
  mkdirSync(DIST_DIR, { recursive: true });
  const allFiles = {}; // locale → { name → {url, sha256, bytes} }
  const manifests = {}; // locale → manifest signé
  let privateKeyPem = process.env.FEED_SIGNING_PRIVATE_KEY;
  let keyId;
  if (!privateKeyPem) {
    if (process.env.DEV_EPHEMERAL_KEY === '1') {
      const ephemeral = generateEphemeralKeyPair();
      privateKeyPem = ephemeral.privateKeyPem;
      keyId = `dev-ephemeral-${ephemeral.publicKeyHex.slice(0, 12)}`;
      console.warn('⚠️  DEV_EPHEMERAL_KEY=1 : signature avec une clé éphémère — NE PAS PUBLIER.');
    } else {
      console.error('❌ FEED_SIGNING_PRIVATE_KEY manquant (ou DEV_EPHEMERAL_KEY=1 pour un build de test)');
      process.exit(1);
    }
  } else {
    keyId = `feed-key-${publicKeyHexFromPrivate(privateKeyPem).slice(0, 12)}`;
  }

  for (const locale of SUPPORTED_LOCALES) {
    const articles = sortArticles(buildArticlesForLocale(locale, allDefault, publishedDefault));
    if (locale !== DEFAULT_LOCALE && locale !== 'fr-FR') {
      // avertissement si des traductions de marques n'existent pas encore
      console.warn(`⚠️  ${locale}: marques reprises depuis brands.${DEFAULT_LOCALE}.json (traductions en attente)`);
    }
    const articlesFeed = { version, locale, generatedAt, rubricVersion: RUBRIC_VERSION, articles };
    const brandsFeed = { version, locale, generatedAt, rubricVersion: brandsDoc.rubricVersion, brands: brandsDoc.brands };

    const files = {};
    for (const [name, doc] of [
      [`articles.${locale}.json`, articlesFeed],
      [`brands.${locale}.json`, brandsFeed],
      ...(locale === DEFAULT_LOCALE && scheduleFeed ? [[`screening-schedule.${locale}.json`, scheduleFeed]] : []),
    ]) {
      const buf = Buffer.from(JSON.stringify(doc, null, 2) + '\n', 'utf8');
      files[name] = { url: feedUrl(locale, name, 'latest'), sha256: sha256(buf), bytes: buf.length };
      writeFileSync(path.join(DIST_DIR, name), buf);
    }

    const payload = { version, files: Object.fromEntries(Object.entries(files).map(([k, v]) => [k, { url: v.url, sha256: v.sha256 }])) };
    const signature = signPayload(payload, privateKeyPem);
    const manifest = { version, generatedAt, locale, signatureAlgorithm: 'ed25519', keyId, signature, payload };
    writeFileSync(path.join(DIST_DIR, `manifest.${locale}.json`), JSON.stringify(manifest, null, 2) + '\n');
    allFiles[locale] = files;
    manifests[locale] = manifest;
  }

  // 4. Copie horodatée pour rollback : dist/versions/<version>/…
  const versionDir = path.join(DIST_DIR, 'versions', version);
  mkdirSync(versionDir, { recursive: true });
  for (const locale of SUPPORTED_LOCALES) {
    for (const name of [...Object.keys(allFiles[locale]), `manifest.${locale}.json`]) {
      copyFileSync(path.join(DIST_DIR, name), path.join(versionDir, name));
    }
    // Manifeste de la version archive pointe vers les URL versionnées (rollback instantané)
    const versionedManifest = structuredClone(manifests[locale]);
    for (const name of Object.keys(versionedManifest.payload.files)) {
      versionedManifest.payload.files[name].url = feedUrl(locale, name, version);
    }
    writeFileSync(path.join(versionDir, `manifest.${locale}.json`), JSON.stringify(versionedManifest, null, 2) + '\n');
  }

  // 5. Empreinte de la clé publique (à épingler dans l'app)
  if (process.env.FEED_SIGNING_PRIVATE_KEY) {
    writeFileSync(path.join(DIST_DIR, 'feed-public-key.hex'), publicKeyHexFromPrivate(privateKeyPem) + '\n');
  }

  console.log(`✅ Flux construits : version=${version}`);
  console.log(`   keyId=${keyId}`);
  for (const locale of SUPPORTED_LOCALES) {
    const articlesFeed = JSON.parse(readFileSync(path.join(DIST_DIR, `articles.${locale}.json`), 'utf8'));
    console.log(`   [${locale}] articles publiés: ${articlesFeed.articles.length}`);
    for (const [name, f] of Object.entries(allFiles[locale])) {
      console.log(`   [${locale}] ${name}: ${f.bytes} octets, sha256=${f.sha256.slice(0, 16)}… → ${f.url}`);
    }
    console.log(`   [${locale}] manifeste: dist/manifest.${locale}.json (signé, ${manifests[locale].signature.slice(0, 16)}…)`);
  }
  console.log(`   rollback:  dist/versions/${version}/`);
}

main();
