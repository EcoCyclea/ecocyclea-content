# ADR-0015 — Résilience du flux signé aux publications partielles (CDN incomplet)

Version: 1.0
Date: December 27, 2026
Status: Accepted

## Contexte

Incident du 2026-12-27 : le manifeste signé `fr-FR` (version `2026-12-27T12-48-04.029Z`)
référait `screening-schedule.fr-FR.json`, mais l'objet n'existait pas sur le CDN (404
persistant). Côté CI, le job `publish` de `content.yml` avait une **liste de fichiers
codée en dur** (`manifest` + `articles` + `brands`) alors que `build-feed.mjs` ajoute
aussi le calendrier de dépistage au manifeste signé : divergence build/publish.

Côté app, `refreshFeedForLocale` téléchargeait **chaque** fichier du manifeste et
échouait en dur sur la moindre erreur HTTP : le 404 faisait avorter tout le
rafraîchissement avant le swap du cache. Résultat : l'app restait indéfiniment sur
son ancien cache (« les derniers articles n'arrivent jamais »), au bootstrap comme
en pull-to-refresh, les 3 retries compris. Le contenu signé était pourtant valide
(signature Ed25519 OK, sha256 OK pour articles/marques, 17 articles à jour).

## Décision

**Un manifeste signé ne doit jamais être « partiellement servi », et le client ne
doit jamais être bloqué par un fichier qu'il ne consomme pas.**

1. **Client (app)** : seuls `articles.<locale>.json` et `brands.<locale>.json` sont
   requis — c'est ce que l'app affiche et persiste. Tout autre fichier du manifeste
   (ex. `screening-schedule`, non consommé par l'app) est **best-effort** : ignoré en
   cas d'erreur réseau ou de sha256 non conforme. Invariants de sécurité inchangés :
   signature Ed25519 vérifiée avant toute écriture, HTTPS obligatoire pour toute URL,
   sha256 vérifié pour tout fichier téléchargé, fichiers requis en échec dur, cache
   conservé en cas d'échec. (`src/data/content/feedClient.ts` + tests de régression.)
2. **CI (publish)** : la boucle d'upload itère sur **tous** les `dist/*.fr-FR.json`
   (hors manifeste) — plus de liste codée en dur — et le **manifeste `latest` est
   uploadé en dernier**, pour qu'un client ne voie jamais un manifeste pointant vers
   des objets pas encore publiés. Le manifeste versionné (`versions/<version>/`) est
   uploadé après ses fichiers de contenu, avant le manifeste `latest`.
3. **Smoke check post-publication** : `tools/verify-published.mjs` (step du job
   `publish`) récupère le manifeste publié sur le CDN, vérifie sa signature Ed25519,
   puis assert HTTP 200 + sha256 conforme pour **chaque** URL du payload. Le job
   échoue sinon. Vérifié : échoue sur le 404 de l'incident, passe au vert quand tous
   les objets sont présents.

## Conséquences

- Une publication partielle côté CDN ne bloque plus jamais les mises à jour de
  contenu consommé par l'app ; elle est de plus détectée en CI à la publication.
- Si un fichier **requis** (articles/marques) est manquant, le client conserve
  l'ancien cache (sûr) et le smoke check CI alerte immédiatement.
- Suivi opérationnel : l'objet `screening-schedule.fr-FR.json` manquant a été
  re-publié par la première exécution du job `publish` corrigé (push sur `main`).
