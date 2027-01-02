# ADR-0008 — Catégorie « associations » dans l'annuaire des acteurs engagés

Version: 1.0
Date: December 26, 2026
Status: Accepted

## Contexte

L'annuaire « Marques engagées » (flux signé `brands.fr-FR.json`) ne listait que des
marques produits, avec six catégories fermées (`culottes-menstruelles`,
`coupe-menstruelle`, `tampons-serviettes-bio`, `lingerie`, `beaute-soins`,
`maison-entretien`) et un champ `priceRange` obligatoire. Les acteurs non
commerciaux — associations de lutte contre la précarité menstruelle, de collecte
ou de recyclage des protections (ex. Règles Élémentaires) — n'entraient dans
aucune catégorie, et le schéma leur imposait un niveau de prix absurde.

## Décisions

1. **Nouvelle catégorie `associations`** ajoutée à la liste blanche
   (`tools/lib/repo.mjs` `BRAND_CATEGORIES`), à l'enum du schéma
   (`schemas/brands.schema.json`) et aux modèles de l'app
   (`src/data/content/models.ts`). Affichée dans son propre groupe « Associations ».
2. **`priceRange` devient optionnel** dans le schéma et dans le type `Brand` de
   l'app : pertinent pour un produit, absurde pour une association. Les entrées
   existantes le conservent. L'app n'affiche la ligne « Niveau de prix » que
   lorsqu'elle est présente.
3. **Premières entrées** : ENDOmind (`brand-0028`, endométriose) et Asso'SOPK
   (`brand-0029`, syndrome des ovaires polykystiques), catégories
   `["associations"]`, sans `priceRange`, score 90, revue Équipe Ecocyclea le
   2027-01-01 (Règles Élémentaires, initialement retenue ici, a été retirée de
   l'annuaire — cf. PR #47).
4. **La grille de revue v1.0 s'applique telle quelle** (matériaux, empreinte
   France, durabilité, labels, emballage/fin de vie) ; les associations sont
   scorées sur leurs actions et leur impact vérifiable. Un label « association »
   n'est pas ajouté au catalogue de labels : la catégorie suffit.
5. **Soumission ouverte** : le formulaire « Proposer une marque » accepte désormais
   aussi la catégorie `associations` (il itère sur `BRAND_CATEGORIES`).

## Conséquences

- Le flux signé gagne une catégorie sans changement de `rubricVersion` (ajout
  rétrocompatible : les apps anciennes ignorent les entrées `associations` qu'elles
  ne connaissent pas, ou les filtrent hors de leurs catégories connues).
- `validate.mjs` continue de contrôler la liste blanche des catégories et le
  score ≥ 60.
