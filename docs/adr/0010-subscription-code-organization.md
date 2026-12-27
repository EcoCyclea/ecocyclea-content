# ADR-0010 — Organisation du code pour le modèle freemium / premium

Version: 1.0
Date: December 26, 2026
Status: Accepted

## Contexte

L'ADR-0009 fixe la décision produit (freemium + abonnement « Ecocyclea Premium »,
4,99 €/mois ou 29,99 €/an, essai 7 jours, achat rattaché au compte Apple/Google via
`react-native-iap`, aucun compte Ecocyclea). Cet ADR documente **comment le code est
organisé** pour implémenter ce gate de fonctionnalités sans violer les hard rules
(données de santé 100 % locales et chiffrées, aucun tracker, contenu éditorial
uniquement via le flux signé).

L'app suit déjà une architecture en couches : `domain` (logique pure, testable,
sans dépendance RN) → `data` (repositories + services IAP) → `core` (stockage MMKV
chiffré, i18n, métriques) → `presentation` (Zustand stores, écrans, composants,
navigation).

## Décisions

1. **Couche `domain/subscription/` — logique pure, zéro dépendance RN** :
   - `entitlements.ts` : types `PlanId`, `FeatureId`, `Entitlements`.
   - `plans.ts` : mapping plan → features (`PLAN_FEATURES`) + définition des plans.
   - `gate.ts` : `hasAccess(feature, entitlements, now?)` — fonction pure qui décide
     l'accès (free = liste restreinte ; premium actif = tout ; premium expiré =
     retombe sur free). Toute la logique de décision est ici, testable unitairement.
2. **Persistance locale chiffrée** : les entitlements sont stockés dans le MMKV
   AES-256 existant (`secureStorage.ts`, nouvelle clé `subscription_entitlements`),
   via un `subscriptionRepository` dans `src/data/repositories/` (même pattern que
   `cycleRepository`). Le statut premium n'est pas une donnée de santé mais reste
   chiffré en local par cohérence ; il est inclus dans `wipeAll()` (RGPD) et exclu
   de `exportAll()` (export de données de santé uniquement).
3. **Store Zustand `subscriptionStore`** (`src/presentation/stores/`) : état
   `entitlements`, actions `loadFromStorage()`, `syncWithStore()` (restore IAP au
   démarrage), `purchase()`, `restore()`, et sélecteur `hasAccess(feature)` qui
   délègue à `domain/subscription/gate.ts`.
4. **IAP isolé dans `src/data/iap/`** : `iapService.ts` (wrapper `react-native-iap` :
   init, fetch products, purchase, restore, finishTransaction), `products.ts` (SKU →
   `PlanId`), `receiptValidator.ts` (validation StoreKit 2 / Play Billing).
5. **Gate UI dans `presentation`** : hook `useFeatureAccess(feature)` + composant
   `<FeatureGate feature="…" fallback={<Paywall/>}>` + écran `PremiumScreen` et route
   `Premium` dans `RootStackParamList`. Usage dans les écrans existants : remplacer le
   bouton verrouillé par le gate (ex. export PDF du rapport de consultation).
6. **Contenu freemium** : le flux signé reste la source unique (hard rule 2). Le gate
   s'applique au cache local du flux (ex. `offline_content_full`) via le
   `contentStore`, sans jamais hardcoder de contenu premium dans l'app.
7. **Métriques** : événements opt-in agrégés 100 % locaux (`metrics.record`) pour
   `paywall_shown`, `purchase_completed`, `restore_done` — jamais de tracking externe.

## Conséquences

- Squelette posé dans cette PR : `src/domain/subscription/{entitlements,plans,gate}.ts`
  + tests `__tests__/subscriptionGate.test.ts`. Le reste (repository, store, IAP,
  écrans) arrive par incréments.
- `tsc --noEmit` + `jest` doivent passer à chaque incrément.
- La logique de gate reste pure : aucun `import` de RN dans `domain/subscription/`.
