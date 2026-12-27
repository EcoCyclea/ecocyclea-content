# ADRs — Architecture Decision Records

Version: 1.0
Date: November 22, 2026

| ADR | Titre | Statut |
| --- | --- | --- |
| [0001](0001-platform-react-native.md) | Fonctionnalités de contenu dans l'app React Native (mapping SwiftUI/Core Data/SFSafariViewController) | Accepted |
| [0002](0002-docs-canonical-in-content-repo.md) | Docs canoniques dans le dépôt `ecocyclea-content` | Accepted |
| [0003](0003-validation-rules-and-reading-time.md) | Règles de validation éditoriale + temps de lecture auto | Accepted |
| [0004](0004-feed-signing-and-versioning.md) | Signature Ed25519, versionnement et rollback du flux | Accepted |
| [0005](0005-feed-client-react-native.md) | ContentFeedClient RN : Ed25519 (@noble), cache atomique MMKV | Accepted |
| [0006](0006-content-features-v1-decisions.md) | Décisions v1 : navigateur in-app, Markdown, worker Cloudflare, plus de marques en dur | Accepted |
| [0007](0007-github-org-secrets-ci.md) | Dépôt dans l'organisation GitHub EcoCyclea, secrets CI et déploiement automatique | Accepted |
| [0008](0008-brand-category-associations.md) | Catégorie « associations » dans l'annuaire des acteurs engagés | Accepted |
| [0009](0009-monetization-subscription-freemium.md) | Monétisation : freemium avec abonnement premium (remplace l'achat unique 19,99 €) | Accepted |
| [0010](0010-subscription-code-organization.md) | Organisation du code pour le modèle freemium / premium (domain/subscription, gate pur, IAP isolé) | Accepted |
| [0011](0011-storage-schema-versioning-and-migrations.md) | Versionnage du contrat de persistance local (schéma MMKV) et migrations chaînées avec backfill rétrospectif | Accepted |
| [0012](0012-screening-schedule-in-signed-feed.md) | Calendrier de dépistage gynécologique dans le flux de contenu signé | Accepted |
| [0013](0013-language-vs-country-and-per-locale-feeds.md) | Langue vs pays, et flux éditoriaux par langue (fr-FR / en-FR) | Accepted |
| [0014](0014-calendar-legend-weekday-font.md) | Police légende/jours du calendrier (Inter, lisibilité petite taille) | Accepted |
| [0015](0015-feed-resilience-partial-publish.md) | Résilience du flux signé aux publications partielles (CDN incomplet) : fichiers auxiliaires best-effort côté client, manifeste uploadé en dernier + smoke check post-publication côté CI | Accepted |
| [0016](0016-product-scanning-open-facts.md) | Scan de produits (beauté & alimentaire) via Open Beauty Facts / Open Food Facts | Accepted |
