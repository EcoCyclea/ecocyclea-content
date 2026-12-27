# ADR-0016 — Scan de produits (beauté & alimentaire) via Open Beauty Facts / Open Food Facts

Version: 1.0
Date: December 26, 2026
Status: Accepted

## Contexte

L'onglet « Impact écologique » doit proposer un scan de produits de beauté (reprendre
le scan de type INCI Beauty) et de nourriture (type Yuka). Ni Yuka ni INCI Beauty
n'exposent d'API publique intégrable. Les deux s'appuient sur des bases ouvertes :
**Open Beauty Facts** (cosmétiques) et **Open Food Facts** (alimentaire), interrogeables
gratuitement par code-barres (GTIN/EAN).

## Décisions

1. **Sources de données** : `GET https://world.openbeautyfacts.org/api/v2/product/{code}.json`
   et `GET https://world.openfoodfacts.org/api/v2/product/{code}.json`, sans clé API,
   avec `?fields=…` pour alléger le payload et `lc=fr` pour les libellés français
   (fallback sur `product_name`).
2. **Verdict « sain / pas sain »** :
   - Alimentaire : verdict natif de l'API — `nutriscore_grade` (A–E), `nova_group` (1–4),
     `ecoscore_grade` (A–E, impact environnemental, aligné avec l'onglet Éco).
   - Beauté : pas de score global côté API ; le verdict est **calculé localement** à
     partir de `ingredients_analysis_tags` (ex. `en:endocrine-disruptor`,
     `en:controversial`, allergènes) et de la liste INCI structurée. Le calcul reste
     100 % on-device.
3. **Confidentialité** : la seule donnée envoyée à un tiers est le **code-barres du
   produit** (donnée produit, pas donnée de santé personnelle) → compatible avec la
   hard rule 1. Pas de compte, pas de tracking. Résultats mis en cache localement
   (MMKV chiffré) pour lecture hors-ligne ; saisie manuelle du code-barres prévue comme
   alternative « zéro réseau ».
4. **États gérés** : `status: 0` (produit inconnu) → état « produit non trouvé » +
   saisie manuelle ; champs manquants (`en:nutriscore-not-computed`, fiche incomplète)
   → affichage partiel honnête, jamais de verdict inventé.
5. **Scan caméra** : V2 (react-native-vision-camera). La V1 démarre avec saisie manuelle
   du code-barres.

## Conséquences

- Nouvelle fonctionnalité premium (ADR-0009) : onglet « Scanner » dans l'écran
  Impact écologique, gate freemium.
- Dépendance réseau sortante documentée (Open Food Facts, association loi 1901,
  conforme RGPD) ; rate-limit ~100 req/min en anonyme, acceptable pour un usage
  individuel.
- Pas de contenu produit en dur dans l'app : tout vient de l'API au moment du scan.
