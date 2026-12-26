# ADR-0012 — Calendrier de dépistage gynécologique : du code embarqué au flux de contenu signé

Version: 1.0
Date: December 26, 2026
Status: Accepted (migration in progress — PR content en revue, conso app en follow-up)

## Contexte

L'app embarque depuis le 2026-12-26 un planificateur de rappels de suivi gynéco
(`ecocyclea/src/core/notifications/gynecoReminderPlanner.ts`) avec le calendrier de
dépistage en constantes : consultation annuelle, frottis à 25/26/28/30 ans puis tous les
5 ans jusqu'à 65 ans, mammographie tous les 2 ans de 50 à 74 ans (recommandations HAS).

Ce calendrier est une **recommandation médicale affichée à l'utilisatrice** (rappels,
volet Suivi, rapport de consultation exportable). Or les règles produit exigent que :

- tout contenu éditorial santé provienne du **flux JSON signé** (Ed25519, clé publique
  épinglée dans l'app) — hard rule n°2 ;
- toute mise à jour de contenu se fasse **sans release de l'app** — hard rule n°3 ;
- tout contenu publié porte le **sign-off de la gynécologue partenaire**
  (`validatedBy` / `validatedByTitle` / `validatedAt`).

Un calendrier codé en dur dans l'app viole les trois : modification = release,
aucune signature, aucun sign-off traçable.

## Décision

1. **Source de vérité** : le calendrier de dépistage est publié comme un document signé
   du flux, `screening-schedule.fr-FR.json`, avec son propre schéma
   (`schemas/screening-schedule.schema.json`) et les champs de sign-off gynécologique
   obligatoires quand `status: "published"` (même règle que les articles).
2. **App** : `gynecoReminderPlanner.ts` garde ses constantes comme **repli (fallback)**
   hors-ligne / avant premier rafraîchissement du flux. Dès que le flux signé contient un
   calendrier valide, il **remplace** les constantes pour les rappels, le volet Suivi et
   le rapport de consultation. Le calendrier affiché/rappelé est donc toujours la version
   signée la plus récente connue de l'appareil.
3. **Rétrocompatibilité** : le manifeste liste les fichiers par nom ; l'ajout d'un
   fichier `screening-schedule.fr-FR.json` est ignoré par les anciennes versions de
   l'app (elles ne lisent que `articles.*` et `brands.*`). La conso côté app arrive avec
   une release ; la publication du calendrier côté contenu peut donc précéder.
4. **Rapport de consultation** : la section « Suivi gynécologique » (dernières dates +
   prochaines échéances + date de naissance) est incluse par défaut, désactivable par
   minimisation — le rapport reste 100 % local, généré on-device.

## Conséquences

- Toute évolution des recommandations (HAS, etc.) se fait par PR dans
  `ecocyclea-content` + sign-off gynécologue + republish CI : **aucune release app**.
- En cas d'indisponibilité du flux, l'app retombe sur les constantes embarquées
  (elles doivent rester alignées avec la dernière version publiée connue).
- Le calendrier du flux doit rester **purement déclaratif** (âges/intervalles), jamais
  de données utilisateur : les données de santé restent 100 % locales (MMKV chiffré).

## Liens

- PR `ecocyclea-content` : schéma + `content/screening/schedule.fr-FR.json` +
  intégration `tools/validate.mjs` / `tools/build-feed.mjs`.
- App : `src/core/notifications/gynecoReminderPlanner.ts` (constantes = fallback),
  `src/domain/report/consultReport.ts` + `reportHtml.ts` (section rapport),
  `src/presentation/screens/ConsultReportScreen.tsx`.
- Spec : `docs/feature-spec-prevention-and-health.md` (section calendrier de dépistage).
