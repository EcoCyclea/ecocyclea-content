# Achat in-app Premium — setup Apple (StoreKit) & tests

Version: 1.0
Date: January 1, 2027

L'abonnement Premium est géré par **StoreKit** via `react-native-iap` v13
(pas de Nitro — compatible avec le build Debug source du repo, voir `ios/Podfile`).
Aucun contenu de santé n'est transmis à Apple : seuls les **entitlements**
(plan + date d'expiration) sont persistés localement, chiffrés (MMKV AES-256),
via `useSubscriptionStore.setEntitlements()` (`src/data/services/purchaseService.ts`).

## 1. Produits dans App Store Connect

Créer un groupe d'abonnements puis 2 produits auto-renouvelables, avec ces
**Product IDs exacts** (mappés dans `src/domain/subscription/skus.ts`) :

| Product ID                  | Type                    | Prix indicatif |
|-----------------------------|-------------------------|----------------|
| `ecocyclea_premium_monthly` | Abonnement auto-renouvelable, 1 mois  | 4,99 €         |
| `ecocyclea_premium_yearly`  | Abonnement auto-renouvelable, 1 an    | 29,99 €        |

Référence de révision : `PLAN_PRICES` dans `src/domain/subscription/plans.ts`.

## 2. Test local sur simulateur (sans compte sandbox)

1. Xcode → sélectionne le scheme `ecocyclea` → **Edit Scheme… → Run → Options**
2. **StoreKit Configuration** : choisir `ios/StoreKit/ecocyclea-premium.storekit`
3. Lancer sur simulateur, ouvrir **Santé → Hygiène de vie → Outils · Scanner un produit**
4. Cliquer « Premium annuel » : la feuille StoreKit de test s'affiche, achat gratuit
5. Vérifier que l'écran passe en mode débloqué (catégories de scan visibles)

Le fichier `.storekit` est aussi éditable dans Xcode (**Editor → StoreKit → file**)
pour tester l'expiration accélérée, les remboursements, etc.

## 3. Test sandbox sur appareil réel

1. App Store Connect → **Users and Access → Sandbox Testers** → créer un compte test
2. Sur l'iPhone : Réglages → App Store → **se déconnecter** du compte Apple de production,
   ne PAS se connecter ici (le compte sandbox se saisit à l'achat)
3. Build release/debug sur l'appareil, acheter via le bouton Premium
4. Le dialog Apple propose de se connecter avec le compte sandbox → acheter
5. Vérifier : écran débloqué, persistance après kill/relaunch (MMKV chiffré),
   « Restaurer mes achats » après réinstallation

## 4. Test sans achat (debug uniquement)

Console Metro (`j` → Debug) :

```js
useSubscriptionStore.getState().setEntitlements({ planId: 'premium_yearly', expiresAt: null, lastSyncedAt: null })
```

Retour free : `setEntitlements({ planId: 'free', expiresAt: null, lastSyncedAt: null })`.

## 5. Points de vigilance

- `purchaseUpdatedListener` termine toujours la transaction (`finishTransaction`),
  même pour un SKU inconnu — pas de transaction StoreKit bloquée.
- En cas d'achat premium actif sur le compte Apple, `initPurchases()` (lancé au
  démarrage dans `AppNavigator`) resynchronise silencieusement les entitlements.
- Pas de serveur de validation de reçu : la confiance repose sur StoreKit.
  Si un backend HDS arrive un jour, la validation serveur s'ajoutera ici (ADR-0009).

## 6. Scan caméra (VisionCamera v3, pré-Nitro)

- Dépendances : `react-native-vision-camera@^3` + `react-native-worklets-core` (PAS la v4+, qui exige Nitro — incompatible build Debug source, cf. `ios/Podfile`). `pod install` requis.
- Détection auto du code-barres via `useCodeScanner` (EAN-13/8, code-128) + saisie manuelle en fallback.
- Verdict via bases ouvertes keyless : **Open Beauty Facts** (beauté) puis **Open Food Facts** (alimentation/ménager), `src/data/services/scanService.ts`. Seul le code-barres est envoyé, uniquement sur scan explicite ; verdict persisté localement chiffré.
- Gate : 3 scans gratuits/mois en free (`FREE_SCAN_LIMIT_PER_MONTH`), illimité + historique en premium. Yuka / 50 millions (QuelProduit) : pas d'API publique → liens externes.
- iOS : `NSCameraUsageDescription` ajouté à `Info.plist` ; Android : permission `CAMERA` (non requise) dans le manifest.
