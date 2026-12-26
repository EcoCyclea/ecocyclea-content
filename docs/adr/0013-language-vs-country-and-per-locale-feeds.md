# ADR-0013 — Langue vs pays, et flux éditoriaux par langue (fr-FR / en-FR)

Version: 1.0
Date: December 26, 2026
Status: Accepted

## Contexte

L'app est France-first et en français natif. On veut permettre à une utilisatrice
française de passer l'app en anglais et de lire **les mêmes articles en anglais**
— sans que la langue change quoi que ce soit aux données pays (régions des marques,
calendrier de dépistage gynéco français).

Le flux signé était mono-locale : `feeds/fr-FR/latest/{manifest,articles,brands}.fr-FR.json`.

## Décision

**La langue et le pays sont deux axes indépendants.**

- **Langue** (`fr`, `en-FR` côté flux) : contenu éditorial traduit. Un flux signé
  par langue : `feeds/<locale>/latest/` avec `manifest.<locale>.json`,
  `articles.<locale>.json`, `brands.<locale>.json`.
- **Pays** (`FR`) : `brands.regions` et le calendrier de dépistage
  (`screening-schedule.fr-FR.json`) restent des données pays, publiées uniquement dans
  le flux de la locale par défaut (`fr-FR`).

**Une traduction partage l'`id` (et le `slug`) de son article source** — c'est ce qui
garantit « le même article, traduit » : l'état de lecture, les « À la une » et les
liens profonds de l'app, keyés par `id`, restent valides quand on change de langue.

### Modèle de source

- `content/health/<cat>/<slug>.md` : article source (français, sign-off gynécologue).
- `content/translations/<lang>/<cat>/<slug>.md` : traduction (ex. `en`), même `id`.
  Le sign-off (`validatedBy`/`validatedAt`) est **repris** de l'article source : la
  validation médicale porte sur l'article, pas sur la traduction.

### Build (`tools/build-feed.mjs`)

Pour chaque locale de `SUPPORTED_LOCALES` (`tools/lib/repo.mjs`) : fusion des articles
publiés avec leurs traductions ; un article publié sans traduction est **repris en
repli** dans la langue par défaut (warning, jamais d'échec de build). Un manifeste
signé (Ed25519) par locale. `validate.mjs` contrôle la parité id/slug et warn sur les
traductions manquantes.

### Côté app

L'app choisit le flux selon sa langue (`feeds/en-FR/latest/…`) et retombe sur
`fr-FR` si un fichier manque. La locale app `en-FR` = « anglais, France » :
format de dates via dayjs `en-gb` (JJ/MM/AAAA, comme attendu en France).

## Conséquences

- Le contenu en anglais se publie **sans release de l'app** (hard rule n°3) dès
  que le CI upload les répertoires `feeds/en-FR/`.
- Les traductions d'articles passent quand même par la revue de PR et portent le
  sign-off de l'article source.
- Les marques en anglais suivront le même mécanisme (`content/translations/en/`
  pour `tagline`/`description`) ; en attendant, le flux `en-FR` reprend les marques
  `fr-FR` (warning au build).
