# ADR-0014 — Police du calendrier : légende et en-têtes de jours en Inter Medium

Version: 1.1
Date: December 27, 2026
Status: Accepted

## Contexte

La table de rôles typographiques d'AGENTS.md assignait la légende du calendrier
et les en-têtes de jours de la semaine à AlwaysForever Regular (`trackedSans`),
avec un tracking large de 0.3em. À 12px (en-têtes de jours), ce tracking rend
les libellés (« L M M J V S D ») difficiles à scanner rapidement. La légende
(20px) hérite du même handicap visuel alors qu'elle sert à décoder des codes
couleur — une tâche fonctionnelle, pas décorative.

## Décision

**La légende du calendrier et les en-têtes de jours passent en Inter Medium,
exposés comme tokens dans `theme.ts` : `typography.calendarLegend` (16px, 20px
jusqu'en v1.0) et `typography.calendarWeekday` (12px).** AlwaysForever reste la police des titres,
salutations, étiquettes de section et états vides.

- `theme.ts` → nouveaux tokens `calendarLegend` / `calendarWeekday` (Inter Medium).
- `CalendarScreen.tsx` → `weekDayLabel` et `legendLabel` consomment ces tokens
  (`[typography.calendarWeekday, styles.weekDayLabel]`, etc.) ; le style local ne
  garde que la couleur.
- `MonthDatePicker` utilisait déjà `typography.caption` (Inter) pour ses en-têtes
  de jours : aucune modification, cohérence renforcée.
- La mini-légende de l'anneau d'accueil (`HomeScreen`) utilisait déjà
  `typography.caption` (Inter) : inchangée.

## Justification (règles UX appliquées dans l'ordre)

1. **Règle 4 (scanning)** : Inter à 12px est plus rapidement décodable
   qu'AlwaysForever avec 0.3em de tracking. Les en-têtes de jours et la légende
   servent à lire vite, pas à afficher la marque.
2. **Règle 8 (plain language)** : la légende explique des codes couleur — texte
   fonctionnel, donc police fonctionnelle (Inter), pas police d'affichage.
3. **Règle 9 (consistency)** : les calendriers sont un pattern standard où les
   jours et la légende sont en sans neutre ; `MonthDatePicker` et la légende de
   l'anneau d'accueil étaient déjà en Inter.

## Conséquences

- La table de rôles d'AGENTS.md est mise à jour : « Calendar legend & weekday
  headers » passe de AlwaysForever à Inter Medium.
- Aucun nouveau fichier de police : Inter-Medium.ttf est déjà embarqué.
- Aucun impact iOS/Android (pas d'enregistrement de police à refaire).

## Révision 1.1 (2026-12-27) — Taille de la légende : 20px → 16px

La légende à 20px/28px dominait visuellement la carte calendrier (plus grosse
que les numéros de jours à 15px et les en-têtes à 12px). Passage à **16px/24px**
— même taille que `bodyLg`, poids Medium conservé — et pastilles de légende
ramenées de 20px à 16px pour rester proportionnées au texte.

Justification (règles UX dans l'ordre) : règle 4 (scanning) — la légende ne doit
pas concurrencer le titre du mois dans la hiérarchie ; règle 9 (consistency) —
16px/24px est déjà le corps standard de l'app (`bodyLg`). Aucun conflit entre
règles, la règle 10 (métrique) n'est pas déclenchée. La famille reste Inter
Medium (décision 1.0 inchangée).
