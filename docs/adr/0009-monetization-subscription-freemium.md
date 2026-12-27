# ADR-0009 — Monétisation : freemium avec abonnement premium (remplace l'achat unique 19,99 €)

Version: 1.0
Date: December 26, 2026
Status: Accepted

## Contexte

La spec produit v1.0 prévoyait un achat unique de 19,99 € pour les fonctionnalités
premium. Après analyse des modèles des leaders du marché (Clue Plus ≈ 9,99 $/mois /
39,99 $/an ; Flo Premium ≈ 9,99–12,99 $/mois / 59,99 $/an ; freemium avec cœur de suivi
gratuit et premium sur les insights avancés), la stratégie retenue est une
**acquisition d'abord** : application gratuite pour constituer une base d'utilisatrices,
puis conversion via un **abonnement premium**.

## Décisions

1. **Modèle freemium + abonnement** « Ecocyclea Premium » :
   - Gratuit pour toujours : suivi de cycle complet, impact écologique, articles santé
     et annuaire de marques ; scan de produits avec limite mensuelle généreuse
     (ex. 5 scans/mois) pendant la phase d'acquisition.
   - Premium : scan illimité (beauté + alimentaire), verdicts détaillés, historique
     des scans, insights éco avancés. Prix indicatifs : **4,99 €/mois ou 29,99 €/an**
     (plan annuel mis en avant, ~40 % de remise), essai gratuit de 7 jours.
2. **Remplace** le modèle « one-time purchase 19,99 € » de la spec v1.0 → spec mise à
   jour en v1.1 §6 dans le même changement.
3. **Hard rules inchangées** : aucune publicité, aucune monétisation des données.
   L'abonnement est un **gate de fonctionnalités pur** : il ne change jamais ce qui
   quitte l'appareil (données de santé 100 % locales, chiffrées MMKV AES-256).
4. **Pas de compte utilisateur** (règle 5) : l'achat est rattaché au compte Apple/Google
   de l'appareil via `react-native-iap` (StoreKit 2 / Play Billing), produit
   **non-consommable/abonnement** configuré dans App Store Connect et Play Console.
   Bouton « Restaurer mes achats » obligatoire. Statut d'achat stocké localement
   (MMKV chiffré).
5. **UX du paywall** (selon UX-GUIDELINES) : prix affiché d'emblée (« paiement unique
   non — abonnement résiliable à tout moment »), CTA unique, pas de dark patterns
   (pas de faux compte à rebours, pas de nagging), trust signal au moment de l'achat
   (« aucune donnée de santé n'est partagée »), lien « Restaurer mes achats » visible.
6. La télémédecine future reste un abonnement **séparé**, non inclus dans Premium.

## Conséquences

- La spec `product-spec.md` passe en v1.1 (§6 réécrite).
- Implémentation à venir : `react-native-iap`, écran paywall dans l'onglet Scanner de
  l'écran Impact écologique, configuration des produits d'abonnement côté stores.
- Conformité : mention claire du prix et de la récurrence (droit de la consommation
  UE/FR), App Store/Play rules sur les essais gratuits et la restauration.
