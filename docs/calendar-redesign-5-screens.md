# Calendar Redesign — 5 Screens

Version: 1.0
Date: December 27, 2026
Status: Proposed redesign of the calendar experience.
Follows: UX-GUIDELINES.md (10 decision rules), UX-METRICS.md, illustration-style.md (folk-art floral), theme.ts (brand palette & typography).

---

## Design rationale (question template answers)

| Question | Answer |
|---|---|
| User's goal | Know where she is in her cycle, see past logged days, and anticipate what's next — at a glance, without hunting. |
| Fastest trustworthy path | One screen shows the month + a summary of "where I am now" at top; tapping a day shows its detail inline (no navigation away). |
| Info needed without leaving | Current phase, next period date, fertile window, today's status — all visible on the main calendar. |
| Hesitation / trust risks | "Is this dot a prediction or real?" → differentiate predicted vs actual visually (solid vs outlined). "What does each color mean?" → inline legend chips, not a separate card. |
| Standard pattern | Month grid (known), week strip (known from Google Calendar / Clue), day detail card (known from detail pages). |
| Metric | `day_saved` completion rate, time-to-log from calendar, tap-through on day cells. |

---

## Screen 1 — Month View (redesigned main calendar)

**Goal:** The primary calendar screen. Month grid with integrated summary header and inline legend chips.

### Layout (top → bottom)

```
┌──────────────────────────────┐
│  CALENDRIER            ‹ ›   │  ← Screen title (trackedSansScreenTitle, left-aligned)
│  ─────────────────────────   │     Month nav: ‹ November 2026 › (displaySerifMd)
│                              │
│  ┌────────────────────────┐  │  ← Summary strip card (see Screen 4 content, compact)
│  │  J14 · Phase folliculaire │  │     One line: cycle day + phase + next period countdown
│  │  Prochaines règles : 5 déc │  │
│  └────────────────────────┘  │
│                              │
│  ┌─ Legend chips (inline) ──┐ │  ← Horizontal scrollable chips, NOT a separate card:
│  │ ● Règles  ● Fertile      │ │     [rose dot] Règles   [terra dot] Fertile
│  │ ● Ovulation  ○ Prédiction │ │     [yellow dot] Ovulation  [outlined dot] Prédiction
│  └──────────────────────────┘ │
│                              │
│  ┌────────────────────────┐  │  ← Calendar grid card
│  │ L  M  M  J  V  S  D     │  │     Weekday header (displaySerif 13px)
│  │     1  2  3  4  5  6   │  │
│  │  7  8  9 10 11 12 13   │  │     Day cells: circle bg by status
│  │ 14 15 16 17 18 19 20   │  │     Today: 2px primary border ring
│  │ 21 22 23 24 25 26 27   │  │     Period: solid rose fill + white number
│  │ 28 29 30               │  │     Fertile: light terra fill + dot
│  │                        │  │     Ovulation: light yellow fill + dot w/ dark ring
│  │                        │  │     Predicted: outlined/dashed border, muted text
│  │                        │  │     Future: dimmed, disabled
│  └────────────────────────┘  │
│                              │
│  [Tap a day → Screen 3]      │
└──────────────────────────────┘
```

### Key changes vs current

| Current | New |
|---|---|
| Legend is a separate card below the grid (scroll to see) | Legend as inline horizontal chips between header and grid — always visible |
| No "where am I" summary | Compact summary strip at top (cycle day + phase + next period) |
| Predicted days look like normal days with a beige dot | Predicted days get a dashed/outlined border to distinguish from actual logged days |
| Tapping a day navigates to Tracking | Tapping a day opens a day detail sheet (Screen 3) with a quick action to go to full tracking |

### Visual spec

- **Background:** `colors.background` (#f9f0e0)
- **Cards:** `colors.surface` (#fffdf8), `borderRadius.lg` (16px), 1px `borderSubtle`
- **Day cells:** `aspectRatio: 1`, `borderRadius.full`, min 36px touch target
- **Today:** 2px ring `colors.primary`, number in `colors.primary`
- **Period (actual):** bg `rgba(192,106,138,0.85)`, white number, small white dot below
- **Period (predicted):** dashed border `colors.period` at 40% opacity, bg transparent, muted number
- **Fertile:** bg `rgba(201,95,66,0.14)`, terra dot below number
- **Ovulation:** bg `rgba(233,185,73,0.25)`, yellow dot with 1.5px `tertiary` ring
- **Legend chips:** pill shape, `surface` bg, 1px border, dot + label (Inter Medium 12px)
- **Summary strip:** tinted card `brandRoseContainer` (#f6dfd6), phase in `displaySerifLg`, countdown in Inter

---

## Screen 2 — Week View (horizontal strip)

**Goal:** Quick scan of the current week — each day as a taller card with status + quick info.

### Layout

```
┌──────────────────────────────┐
│  CALENDRIER            ‹ ›   │
│  ─────────────────────────   │
│  Semaine du 23 nov. – 29 nov │  ← Week range label (displaySerifMd)
│                              │
│  ┌────┐ ┌────┐ ┌────┐ ┌────┐│  ← Horizontal scrollable week cards
│  │ 23 │ │ 24 │ │ 25 │ │ 26 ││     Each card: day number (big, displaySerif)
│  │Lun │ │Mar │ │Mer │ │Jeu ││     weekday (caption), status color band at bottom
│  │ ●  │ │    │ │ ○  │ │    ││     dot: rose=period, terra=fertile, yellow=ovulation
│  │Règles│ │    │ │Fertile│ │   │     status label (caption, only if status)
│  └────┘ └────┘ └────┘ └────┘│     Today card: 2px primary ring
│   ▲                          │     Tapped card: elevated (border primary)
│  ┌────────────────────────┐  │
│  │  Day detail (Screen 3)  │  │  ← Tapping a day card shows detail below the strip
│  └────────────────────────┘  │
└──────────────────────────────┘
```

### Key differences from Month View

- Day cards are taller (show day number + weekday + status label), not just circles
- Horizontal scroll to move between weeks (swipe gesture)
- Selected day detail appears inline below the strip (no modal, no navigation)
- Better for: quickly checking "what's happening this week" without scanning a full month

### Visual spec

- **Week card:** width ~72px, `surface` bg, `borderRadius.md` (12px), padding 8px
- **Day number:** `displaySerif` 24px, centered
- **Weekday:** Inter caption 11px, uppercase, `textSecondary`
- **Status band:** bottom of card, 4px tall, colored by status (rose/terra/yellow/beige)
- **Status label:** Inter caption 10px below the dot, only when status ≠ none
- **Selected:** border 2px `colors.primary`
- **Today:** border 2px `colors.primary` + small "Auj." badge

---

## Screen 3 — Day Detail (inline card / bottom sheet)

**Goal:** Show everything about a single day without leaving the calendar. Appears when tapping a day cell.

### Layout (inline card below the grid, or bottom sheet on week view)

```
┌──────────────────────────────┐
│  ┌────────────────────────┐  │
│  │  Mercredi 25 novembre  │  │  ← Date header (displaySerifMd, capitalize)
│  │                        │  │
│  │  ┌────────┐            │  │
│  │  │ ●      │  Phase     │  │  ← Status badge (pill): "Fenêtre fertile"
│  │  │ Règles │  folliculaire│ │     colored bg by status, white text
│  │  └────────┘            │  │
│  │                        │  │
│  │  Flux : Moyen          │  │  ← Logged flow (if any): Inter bodyMd
│  │  Symptômes :           │  │  ← Logged symptoms as chips (if any)
│  │  [Maux de tête] [Fatigue]│  │
│  │  Notes : "..."         │  │  ← Note text (if any), truncated to 2 lines
│  │                        │  │
│  │  ┌──────────────────┐  │  │
│  │  │ Voir / modifier    │  │  │  ← Primary action: go to full tracking for this day
│  │  │ la journée       │  │  │     (Button, primary filled)
│  │  └──────────────────┘  │  │
│  │  [Fermer ✕]            │  │  ← Dismiss (ghost button, top-right of card)
│  └────────────────────────┘  │
└──────────────────────────────┘
```

### Empty state (no data for this day)

```
│  ┌────────────────────────┐  │
│  │  Vendredi 28 novembre  │  │
│  │                        │  │
│  │  Aucune donnée pour    │  │  ← Empty state (trackedSansTitle, centered, textSecondary)
│  │  cette journée         │  │
│  │                        │  │
│  │  ┌──────────────────┐  │  │
│  │  │ Ajouter une saisie │  │  │  ← Primary action: log this day
│  │  └──────────────────┘  │  │
│  └────────────────────────┘  │
```

### Future day (disabled)

```
│  ┌────────────────────────┐  │
│  │  Samedi 5 décembre     │  │
│  │                        │  │
│  │  Jour à venir —        │  │  ← Hint text (bodyMd, textSecondary)
│  │  pas encore saisissable│  │
│  └────────────────────────┘  │
```

### Visual spec

- **Container:** `surface` card, `borderRadius.lg`, slide-up animation (bottom sheet on week view, inline expand on month view)
- **Status badge:** pill, colored bg by status, white Inter Medium 14px text
- **Symptom chips:** `brandRoseContainer` bg, `borderRadius.full`, Inter 12px
- **Primary button:** `colors.primary` filled, white text, `borderRadius.DEFAULT`
- **Dismiss:** ✕ icon top-right, 44px touch target

---

## Screen 4 — Cycle Summary (top-of-calendar strip, expanded)

**Goal:** Answer "where am I right now?" in one glance. This is the compact strip on Screen 1, tappable to expand.

### Compact (default, on Month View)

```
┌──────────────────────────────┐
│  ┌────────────────────────┐  │
│  │  J14                   │  │  ← trackedSansBold 28px (cycle day)
│  │  Phase folliculaire    │  │  ← displaySerifMd 20px (phase name)
│  │  Prochaines règles     │  │  ← Inter caption, textSecondary
│  │  dans 14 jours · 5 déc │  │  ← Inter bodyMd, periodDeep
│  └────────────────────────┘  │
│  [tap to expand →]           │
└──────────────────────────────┘
```

### Expanded (full summary card)

```
┌──────────────────────────────┐
│  ┌────────────────────────┐  │
│  │  ┌────┐                │  │
│  │  │ J14│  Phase         │  │  ← Mini CycleRing (size 120) on left
│  │  │    │  folliculaire  │  │     + cycle day + phase on right
│  │  └──┬─┘                │  │
│  │     │                  │  │
│  │  ┌──────────────────┐  │  │
│  │  │ Prochaines règles │  │  │  ← Section: predictions
│  │  │ 5 – 9 décembre    │  │  │     date range (Inter bodyLg)
│  │  │ (dans 14 jours)   │  │  │     countdown (caption, textSecondary)
│  │  ├──────────────────┤  │  │
│  │  │ Fenêtre fertile   │  │  │
│  │  │ 24 nov – 1er déc  │  │  │
│  │  │ Ovulation estimée │  │  │
│  │  │ 29 novembre       │  │  │
│  │  ├──────────────────┤  │  │
│  │  │ Cycles enregistrés│  │  │  ← Stats mini-grid (like HistoryScreen)
│  │  │ 28j moy · 5j règles│  │  │     avg cycle / avg period / count
│  │  └──────────────────┘  │  │
│  └────────────────────────┘  │
└──────────────────────────────┘
```

### No-data state (no period logged yet)

```
┌──────────────────────────────┐
│  ┌────────────────────────┐  │
│  │   [floral illustration]│  │  ← Folk-art flower PNG (generated, rose poudré)
│  │                        │  │
│  │  Commencez ici         │  │  ← trackedSansTitle, centered
│  │  Signalez vos dernières│  │  ← bodyMd, textSecondary, centered
│  │  règles pour voir les │  │
│  │  prédictions           │  │
│  │                        │  │
│  │  ┌──────────────────┐  │  │
│  │  │ Signaler mes règles│  │  │  ← Primary button
│  │  └──────────────────┘  │  │
│  └────────────────────────┘  │
└──────────────────────────────┘
```

### Visual spec

- **Compact strip:** `brandRoseContainer` (#f6dfd6) bg, `borderRadius.lg`, padding 16px, row layout
- **Expanded:** `surface` card, mini CycleRing (reuse component at size 120), sections separated by 1px `borderSubtle` dividers
- **Prediction rows:** label (caption uppercase, textSecondary) + value (bodyLg, textPrimary) in row
- **Stats mini-grid:** 3 columns, same style as HistoryScreen stat items (`brandRoseContainer` tiles)
- **Empty state illustration:** folk-art floral PNG (scalloped petals, rose poudré + terra cotta, cream bg) — generated via the same pipeline as tab icons

---

## Screen 5 — Calendar Guide / "Comment lire ce calendrier"

**Goal:** First-time or confused user taps "?" → explainer overlay/screen showing what each color and dot means, with visual examples.

### Layout (modal overlay or dedicated screen)

```
┌──────────────────────────────┐
│  ✕                    Comment │  ← Header: title + close
│                       lire    │
│  ┌────────────────────────┐  │
│  │                        │  │
│  │  ●  Règles             │  │  ← Each row: visual example + label + description
│  │     Pastille rose      │  │     "Vos règles enregistrées. Les jours réels
│  │     pleine, chiffre    │  │      apparaissent en rose plein."
│  │     blanc.             │  │
│  │                        │  │
│  │  ◌  Prédiction         │  │  ← Predicted: dashed circle example
│  │     Cercle en pointillés│  │     "Les prochaines règles prédites apparaissent
│  │                        │  │      en pointillés — ce sont des estimations."
│  │                        │  │
│  │  ●  Fenêtre fertile    │  │  ← Fertile: terra dot
│  │     Pastille terra     │  │     "Les jours où vous êtes fertile (estimé)."
│  │                        │  │
│  │  ◉  Ovulation estimée  │  │  ← Ovulation: yellow dot w/ ring
│  │     Pastille jaune     │  │     "Le jour estimé de l'ovulation."
│  │     avec liseré foncé  │  │
│  │                        │  │
│  │  ◯  Aujourd'hui        │  │  ← Today: ring example
│  │     Cercle entouré     │  │     "Aujourd'hui est toujours entouré."
│  │                        │  │
│  │  ────────────────────  │  │
│  │  💡 Les prédictions     │  │  ← Tip box (sage tint bg)
│  │     s'affinent avec    │  │     "Plus vous enregistrez de cycles, plus les
│  │     chaque cycle.      │  │      prédictions sont précises."
│  └────────────────────────┘  │
└──────────────────────────────┘
```

### Visual spec

- **Overlay:** `colors.overlay` (rgba 50% black) backdrop, card centered, `surface` bg, `borderRadius.xl` (24px), max-width 340px
- **Example dots:** rendered exactly as they appear in the calendar (same sizes, colors, borders) — visual consistency (rule 9)
- **Rows:** 44px min height, dot example (24px circle) + text block (label Inter SemiBold 14px + description Inter 13px textSecondary)
- **Tip box:** `sustainabilityTint` bg (sage 14%), `borderRadius.md`, sage icon + Inter 13px text
- **Close:** ✕ top-right, 44px touch target, or tap backdrop to dismiss
- **Trigger:** "?" icon button next to the screen title on Month View (44px touch target, `textSecondary` color)

---

## Implementation notes

### Components to create/reuse

| Component | Reuse / New | Notes |
|---|---|---|
| `Screen`, `Card`, `SectionTitle`, `Button` | Reuse | Existing design system components |
| `CycleRing` | Reuse | For expanded summary (Screen 4) at size 120 |
| Month grid | Modify `CalendarScreen.tsx` | Add predicted-day dashed borders, inline legend chips |
| Week strip | New component `WeekStrip.tsx` | Horizontal scroll of day cards |
| Day detail | New component `DayDetailCard.tsx` | Inline expand or bottom sheet |
| Summary strip | New component `CycleSummaryStrip.tsx` | Compact + expanded states |
| Guide modal | New component `CalendarGuideModal.tsx` | Overlay with examples |
| Legend chips | New component `LegendChips.tsx` | Horizontal scrollable pill chips |

### i18n keys to add (fr.ts)

```ts
calendar: {
  // ... existing keys ...
  weekOf: 'Semaine du {{start}} – {{end}}',
  guideTitle: 'Comment lire ce calendrier',
  guidePeriodDesc: 'Vos règles enregistrées apparaissent en rose plein.',
  guidePredictionDesc: 'Les prochaines règles prédites apparaissent en pointillés — ce sont des estimations.',
  guideFertileDesc: 'Les jours de votre fenêtre fertile (estimée).',
  guideOvulationDesc: 'Le jour estimé de l’ovulation.',
  guideTodayDesc: 'Aujourd’hui est toujours entouré.',
  guideTip: 'Plus vous enregistrez de cycles, plus les prédictions sont précises.',
  dayDetailEmpty: 'Aucune donnée pour cette journée',
  dayDetailAdd: 'Ajouter une saisie',
  dayDetailFuture: 'Jour à venir — pas encore saisissable',
  summaryNextPeriod: 'Prochaines règles',
  summaryInDays: 'dans {{count}} jours',
  summaryFertileWindow: 'Fenêtre fertile',
  summaryOvulation: 'Ovulation estimée',
  summaryStartHere: 'Commencez ici',
  summaryStartDesc: 'Signalez vos dernières règles pour voir les prédictions',
  statusFertile: 'Fenêtre fertile',
  statusPeriod: 'Règles',
  statusOvulation: 'Ovulation',
  statusPredicted: 'Prédiction',
  statusToday: 'Aujourd’hui',
  flowLabel: 'Flux',
  symptomsLabel: 'Symptômes',
  notesLabel: 'Notes',
  viewDay: 'Voir / modifier la journée',
}
```

### Animation & interaction

- Day detail card: slide-up 200ms ease-out (bottom sheet) or expand 150ms (inline)
- Week strip: horizontal scroll with snap to week
- Month nav: fade transition between months 150ms
- All touch targets ≥ 44px (WCAG AA)

### Metrics to instrument (per UX-METRICS.md)

| Event | Screen | Question |
|---|---|---|
| `calendar_day_tapped` | Month / Week | Do users explore individual days? |
| `calendar_guide_opened` | Guide | Is the legend insufficient on its own? |
| `calendar_summary_expanded` | Summary | Do users want more cycle info on the calendar? |
| `calendar_week_swiped` | Week view | Is the week view used, or just month? |
