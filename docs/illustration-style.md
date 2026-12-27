# Illustration & Icon Style — « folk-art floral »

Version: 1.0
Date: November 25, 2026
Status: Canonical for all app illustrations and icons

## Reference

![Référence de style](assets/illustration-style-reference.png)

Source: Pinterest pin (floral uterus illustration). This is the visual north star for
**every** illustration and icon in the app — not just the tab bar.

## Characteristics

- Flat vector **folk-art** illustration, no gradients, no shadows inside the artwork.
- Bold, organic, slightly symmetric central silhouette.
- **Scalloped multi-petal flowers** (5–8 rounded petals), botanical sprigs and leaves
  with visible stems, tiny **dot accents** scattered around.
- Soft pastel fills; details/outlines in a darker shade of the same hue family.
- Warm cream background (`#f9f0e0`) or transparent for icons.

## Brand palette mapping

The palette source of truth is `src/core/theme/theme.ts` (`colors`). The reference uses a
periwinkle blue that has **no brand equivalent** — translate it as follows:

| Reference color | Brand equivalent |
| --- | --- |
| Periwinkle / cool blue base | rose poudré family `#c06a8a` / `#f9bdd0`, or sage `#476b57` |
| Orange flowers | terra cotta `#c95f42` / deep `#a64a28` |
| Yellow flowers / dots | amber yellow `#e9b949` |
| Pink blossoms | rose `#c06a8a` / brand rose `#f9bdd0` |
| Navy line details | deep sage `#3f6350` or `brandRoseDeep` `#b04a78` |
| Cream background | `#f9f0e0` (background) / `#fffdf8` (surface) |

Per-tab accent color: home = terra cotta (primary), calendar = rose poudré (period),
eco = sage (secondary), settings = neutral (onSurface).

## Where it applies

- Bottom tab-bar icons (done — see below).
- Empty states, onboarding/setup illustrations, section headers (Santé, Marques engagées),
  category icons, any future decorative artwork. **Same style everywhere.**

## Tab-bar icon mechanics (how to add/change icons)

1. Edit the palette-driven SVG functions in `scripts/generate-tab-icons.js`
   (repo root of the app). One function per icon, 24×24 viewBox, `BRAND` and `MUTED` palettes.
2. Run `node scripts/generate-tab-icons.js` → writes
   `assets/icons/tab-<name>-<active|inactive>.png` + `@2x` + `@3x` (24/48/72 px).
3. `src/presentation/components/icons/TabIcon.tsx` maps `name` → PNG pair
   (require paths need **four** `../` from `icons/` to reach `assets/`).
   `GlassTabBar.tsx` tints the active pill + label with `TAB_COLORS` from `TabIcon.tsx`.
4. Rules: readable at 24 pt (bold filled shapes, minimal internal detail); active/inactive
   differ by palette only (MUTED = warm grays); labels keep WCAG AA contrast.
5. Verify: `npx tsc --noEmit && npx jest` must pass. With Metro running, asset changes
   only need a reload — no native rebuild.

## Hard constraints

- **Never add `react-native-svg` or native font-icon libraries.** RN 0.88's prebuilt
  `React.xcframework` hides C++ debug symbols, so source-built Fabric components fail to
  link in Debug (see comments in `ios/Podfile`). PNG assets have zero native footprint.
- iOS Debug builds compile RN core + Hermes **from source** (`RCT_USE_PREBUILT_RNCORE=0`,
  `RCT_BUILD_HERMES_FROM_SOURCE=true` in `ios/Podfile`) — do not flip these back without
  reading the Podfile comments. First build is slow (~10 min, one-time).
- Jest must ignore `ios/Pods/` (configured in `jest.config.js`).
