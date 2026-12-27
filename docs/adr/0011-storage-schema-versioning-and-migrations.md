# ADR-0011 — Versionnage du contrat de persistance local et migrations chaînées

Version: 1.0
Date: December 26, 2026
Status: Accepted

## Contexte

Toutes les données de santé (cycles, jours, éco-logs, suivi médical, profil) sont des
JSON plats écrits dans le MMKV chiffré (`src/core/storage/secureStorage.ts`), **sans
aucune version de contrat**. Il n'y a pas d'API distante pour ces données (règle dure :
santé 100 % local) : le « contrat d'API » à versionner est la **forme des JSON persistés**.

Conséquence du statu quo : si une release change la forme d'un type
(`src/domain/types.ts`), les installations existantes lisent un contrat inconnu → perte ou
corruption silencieuse des historiques. Il faut pouvoir **versionner les historiques et
réparer les gaps rétroactivement** (backfill de champs manquants sur des données anciennes).

## Décision

- **Version de schéma séparée de la version d'app** : `STORAGE_SCHEMA_VERSION` (entier,
  `src/core/config/app.ts`) est la seule version qui déclenche des migrations ;
  `APP_VERSION` reste marketing (diagnostic via `migration_meta.fromAppVersion`).
  Installations historiques sans version estampillée = version 0.
- **Registre append-only** (`src/core/storage/migrations/registry.ts`) : une migration
  par changement de contrat, chaînée et cumulative (v-1 → v), immuable une fois livrée.
  Le bump de `STORAGE_SCHEMA_VERSION` + la migration vont dans la **même PR** que le
  changement de type.
- **Contexte de migration global** (`MigrationContext`) : chaque migration lit/écrit
  **toutes** les collections brutes, ce qui permet le backfill rétrospectif
  cross-collection (ex. dériver `Cycle.periodLength` des entrées `flow` de `cycle_days`).
- **Runner synchrone au boot** (`runner.ts`, appelé dans `App.tsx` avant toute lecture
  des stores — MMKV est synchrone) :
  1. snapshot de toutes les clés de données vers `backup_schema_v<version>__<clé>` ;
  2. migration + validation (lève → rollback) ;
  3. commit : `storage_schema_version` écrite **en dernier** ;
  4. rollback sur échec : restauration du snapshot, version inchangée, méta
     `status: 'failed'` + métrique opt-in `storage_migration_failed`. Le runner ne lève
     jamais d'exception — les données de santé ne sont jamais perdues.
- **Rétention des backups** : seul le snapshot le plus ancien (données originales avant
  la première migration de la chaîne) est conservé, pour réparer rétroactivement ;
  il reste dans le MMKV chiffré et est vidé par `wipeAll()` (RGPD).
- **Gouvernance** : jamais de rétrogradation (version stockée > version cible = no-op) ;
  `exportAll()` inclut la version de schéma.

## Conséquences

- Toute évolution de contrat suit le pattern : append migration + bump
  `STORAGE_SCHEMA_VERSION` + tests (chaîne, idempotence, rollback) dans la même PR.
- Le premier incrément (v1) est un no-op d'estampillage : il pose l'infrastructure sans
  toucher aux données existantes.
- Le flux de contenu reste versionné indépendamment (manifeste signé Ed25519, ADR-0004).

## Fichiers touchés (squelette v1)

- `src/core/config/app.ts` (`STORAGE_SCHEMA_VERSION = 1`)
- `src/core/storage/secureStorage.ts` (clés `storage_schema_version`, `migration_meta`,
  `STORAGE_KEYS`, `backupKeyFor`, accès brut, export RGPD)
- `src/core/storage/migrations/{types,registry,runner,index}.ts` (nouveaux)
- `src/core/metrics/metrics.ts` (événement `storage_migration_failed`)
- `App.tsx` (appel de `runMigrations()` au boot)
- `__tests__/storageMigrations.test.ts` (7 tests)
