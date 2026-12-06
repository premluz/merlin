# Astryx bridge log

Semantic ↔ Astryx cascade variable mappings, logged in the same change that
introduces the mapping. Astryx original values pulled verbatim from
`pnpm exec astryx docs tokens` (0.1.4) on 2026-07-08.

Two bridge directions exist, for two different purposes — do not conflate them:

- **Direction A — pass-through** (`theme.default.css`): semantic token resolves
  TO the Astryx variable (`--surface-0: var(--color-background-body)`). This is
  what CLAUDE.md §5 means by "theme.default.css maps every semantic token to the
  active Astryx cascade variable." It lets our own components (which consume
  only semantic tokens) inherit Astryx's own light-dark() behavior, unmodified.
- **Direction B — override** (`theme.ops-dark.css`, `theme.glass.css`): Astryx
  variable resolves TO the semantic token (`--color-background-body: var(--surface-0)`).
  This is tokens-spec.md's "Astryx cascade overrides restated in OKLCH" — it lets
  Astryx's OWN components (wrapped, not forked) pick up our bespoke ◆ colors too.

A theme file uses one direction or the other, never both for the same variable.

## theme.default.css (pass-through, direction A)

| Meridian semantic | Astryx variable | Astryx original (light / dark) |
| --- | --- | --- |
| `--surface-0` | `--color-background-body` | `#F1F4F7` / `#111112` |
| `--surface-1` | `--color-background-surface` | `#FFFFFF` / `#1F1F22` |
| `--surface-2` | `--color-background-card` | `#FFFFFF` / `#1F1F22` |
| `--surface-3` | `--color-background-popover` | `#FFFFFF` / `#28292C` |
| `--ink-primary` | `--color-text-primary` | `#0A1317` / `#DFE2E5` |
| `--ink-secondary` | `--color-text-secondary` | `#4E606F` / `#AAAFB5` |
| `--ink-muted` | `--color-text-disabled` | `#A4B0BC` / `#6F747C` |
| `--accent-signal` | ~~`--color-accent`~~ **overridden, see below** | `#0064E0` / `#2694FE` (stale — see note) |
| `--accent-alert` | `--color-error` | `#E3193B` / `#F5394F` |
| `--accent-warn` | `--color-warning` | `#E9AF08` / `#F2C00B` |
| `--accent-ok` | `--color-success` | `#0D8626` / `#0D8626` |
| `--delta-up` | `--color-icon-green` | `#0D8626` / `#26A756` |
| `--delta-down` | `--color-icon-red` | `#D31130` / `#E3193B` |
| `--edge` | ~~`--color-border`~~ **overridden, see below** | `#05365919` / `#F2F4F619` (stale — see note) |
| `--viz-1` | `--color-icon-blue` | `#0064E0` / `#2694FE` |
| `--viz-2` | `--color-icon-teal` | `#009688` / `#26A69A` |
| `--viz-3` | `--color-icon-yellow` | `#FBC02D` / `#FFEE58` |
| `--viz-4` | `--color-icon-purple` | `#5B08D8` / `#7952FF` |
| `--viz-5` | `--color-icon-red` | `#D31130` / `#E3193B` |
| `--viz-6` | `--color-icon-green` | `#0D8626` / `#26A756` |

`--viz-1`…`--viz-6` (2026-07-10 addition, ruled by Prem): a 6-slot categorical
series palette for chart nodes (recharts), distinct from the single-hue
`--accent-*` set. `theme.default.css` maps them to 6 of Astryx's 10 named
`--color-icon-*` hue families (blue/teal/yellow/purple/red/green — chosen for
rough hue correspondence with the ◆ OKLCH hues below; cyan/gray/pink/orange
left unused). No direction-B bridge-back exists for these: unlike surfaces/
ink/accent/edge, Astryx's named hue families aren't a single semantic slot —
they're reused by many unrelated Astryx components, so forcing e.g.
`--color-icon-blue: var(--viz-1)` would silently recolor anything else on the
page using Astryx's "blue," not just charts. ops-dark/glass author their own
OKLCH values directly instead (see each file) — provisional pending Prem's ◆
tuning, not yet finalized.

`--edge-highlight`, `--surface-blur`, `--surface-opacity`, `--glow`, `--scrim`
have no Astryx equivalent — set to neutral/off (`transparent`, `0px`, `1`,
`none`, `transparent`). Not a color decision, so it doesn't compromise the
"no Meridian-authored OKLCH" rule for this file.

Note: `--color-accent`/`--color-error`/etc. above resolve to genuinely
different colors per stock theme (neutral vs stone) and per light/dark —
confirmed visually via test:visual (`default × neutral × light` renders
Astryx's actual dark-gray/red/olive/green palette, nothing like ops-dark's
saturated blue/red/orange/green).

`--accent-signal` override (2026-08-30, direct order — third confirmed
illegible-chart-line occurrence: ring-chart, TrendChart, EarningsHistoryChart).
This row's own `#0064E0`/`#2694FE` values, pulled from `astryx docs tokens`
on 2026-07-08, are STALE against the currently installed
`@astryxdesign/theme-neutral@0.1.4`/`theme-stone@0.1.4` — confirmed by
reading each package's own `dist/theme.css` directly rather than trusting
this doc: both stock themes' real base `--color-accent` is monochrome
(`light-dark(#262626, #ebebeb)` neutral, `light-dark(#25252a, #f3f3f5)`
stone), not blue. Correct for Astryx's own UI chrome (a neutral accent is
the intended read for their buttons/focus rings); illegible as a chart-line
color, which several of our own components use `--accent-signal` for.
`theme.default.css`'s `--accent-signal` is now the one deliberate exception
to this file's own pass-through (Direction A) for every other token — it
reuses ops-dark's/glass's own already-proven authored value verbatim
(`oklch(.78 .14 225)`, confirmed 7.8:1 against this theme's own `--surface-1`
via canvas-based sRGB resolution, comfortably past WCAG AA's 4.5:1 floor)
rather than inventing a new hue. `--color-accent` itself is untouched —
Astryx's own components keep their own neutral accent unmodified; only the
semantic `--accent-signal` token our own components read is overridden.

## theme.ops-dark.css / theme.glass.css (override, direction B)

Same target Astryx variables as the table above, reversed direction — see
each file directly for its ◆ OKLCH values (ops-dark's are the original
tokens-spec.md ops-dark ◆ spec; glass's are tokens-spec.md's glass ◆ spec).
Both set `color-scheme: dark` and are scheme-locked (see below) — neither
is affected by the `astryxScheme` toggle.

## theme.safe-one.css (override, direction B)

Registered Phase 20 WO-2 (2026-08-15), a genuinely new 4th theme — not a
retune of ops-dark, not applied to any existing theme. Same target Astryx
variables as the table above, reversed direction (same posture as ops-
dark/glass); see the file directly for its own ◆ OKLCH values. Derived
from the supplied SAFE ONE reference screenshots (a cybersecurity-risk
dashboard), not from tokens-spec.md — no spec entry exists for this
theme yet; tokens-spec.md should gain one if this theme is promoted past
its current WO-2 scope. Scheme-locked (`color-scheme: dark`), unaffected
by `astryxScheme`, same as ops-dark/glass.

Structural notes for a future reader diffing this against ops-dark/glass:
surfaces/ink/accent-signal all share hue 285 (this codebase's existing
"purple" anchor, already `--viz-4`'s hue) rather than the other three
themes' hue 250 — a deliberate per-theme hue choice, not a typo.
`--accent-alert/-warn/-ok` and `--delta-up/-down` stay on their existing
hues across every theme (principle 8: tone/direction semantics are not a
per-theme taste dial). `--viz-1`…`--viz-6` also stay on their existing
hues/order — a "promote green to --viz-1" swap was tried and reverted in
this same change after confirming `--viz-1` is read by exactly ONE
consumer in the whole component tree (`AnalystConsensus.tsx`'s "bearish"
segment); swapping it would have painted bearish sentiment green,
backwards from every other theme's blue-for-bearish ordering, for zero
real benefit toward the reference's own look. The reason it's zero
benefit: every chart node's actual PRIMARY series color is
`--accent-signal`, not `--viz-1` — confirmed by reading `TimeSeries.tsx`/
`BarSeries.tsx`/`RingChart.tsx` directly, none of their own color arrays
start at `--viz-1`. `TimeSeries.tsx`'s primary trend line/area fill is
hardcoded to `--accent-signal` at 3 call sites (stroke + gradient stops),
consistent with every other registered theme — a real token-architecture
finding, not an oversight: the SAFE ONE reference shows a purple
interactive accent alongside green primary trend charts (two different
colors on one shared token), which the current architecture can't
express without a new `--chart-primary`-class token and a TimeSeries.tsx
component change. Ruled 2026-08-15: ship WO-2 with `--accent-signal`
purple everywhere including TrendChart/TimeSeries' primary line —
architecturally consistent with every other theme over matching the
reference's own green trend-line exactly; flagged as a known, accepted
deviation, not silently resolved either direction.
Surfaces are opaque oklch (no alpha channel, `--surface-opacity:
1`) — the reference's "glass-panel" read comes from `--surface-blur`/
`--edge`/`--spec-alpha` alone, not from true translucency the way
`theme.glass.css`'s own surfaces work.

## tokens.base.css (primitive bridge)

| Astryx variable | Purpose | Meridian primitive |
| --- | --- | --- |
| `--font-family-body` | Astryx's default UI sans stack | `--font-ui` falls back to it: `var(--font-family-body, system-ui, sans-serif)` |

Astryx ships colors as hex/`light-dark()` internally (their package, not ours
— the hex ban applies to code we author).

Not yet mapped in any direction: `--color-warning-muted`, `--color-success-muted`,
`--color-error-muted` — no component consumes them yet; map when one does. The
categorical data-viz palette (`--color-*-blue/cyan/gray/...`) is now partially
mapped — see `--viz-1`…`--viz-6` above (direction A only, by design).

## Stock theme wiring (data-astryx-theme)

`@astryxdesign/core`'s base CSS (`reset.css`, `astryx.css`) and both stock
theme CSS files (`theme-neutral/theme.css`, `theme-stone/theme.css`) are
imported globally in `.storybook/preview.ts`. Astryx scopes each stock
theme via `@scope ([data-astryx-theme="neutral"]) to ([data-astryx-theme])`,
independent of our own `data-theme` attribute — orthogonal axes on the same
root element. Astryx's theme CSS lives in `@layer astryx-theme`; direction-B
overrides in theme.ops-dark.css/theme.glass.css are unlayered, so they always
win over Astryx's own color values regardless of cascade order — CSS layers
rank any layered rule below any unlayered one. Direction-A pass-through in
theme.default.css doesn't override anything, so stock-theme colors flow
through untouched there, which is the point.

What Astryx's stock themes control regardless of theme/direction: typography
scale (`--font-size-*`, `--text-heading-*-leading`) and motion durations
(`--duration-fast/medium/...`) — these differ genuinely between neutral and
stone in all three Meridian themes, since none of the three bridge them.

## Light/dark pinning (color-scheme) — ops-dark & glass only

Each stock theme has ~96 `light-dark()`-valued variables neither ops-dark
nor glass bridges (syntax highlighting, muted status variants, categorical
data-viz colors). `light-dark()` resolves off the CSS `color-scheme`
property. `theme.ops-dark.css` and `theme.glass.css` set `color-scheme: dark`
— since both are fixed dark ◆ registers, this pins every unmapped Astryx
variable to its dark branch deterministically, regardless of the viewer's
OS/browser preference. Confirmed side effect via test:visual: browsers also
use `color-scheme` to pick the default canvas behind fully transparent
content, so glass's `--surface-0: transparent` falls back to a dark canvas
instead of white when no backdrop is supplied — closer to the spec's "AR
overlay" register.

`theme.default.css` deliberately does NOT set `color-scheme` — as a pure
pass-through, it has no register of its own to pin; Astryx's own light/dark
behavior (or the `astryxScheme` toggle, in Storybook) governs it directly.

## Exposing Astryx's light mode (astryxScheme global)

`.storybook/preview.ts` has a third, independent toolbar global,
`astryxScheme` (`dark` | `light`, default `dark`), applied via
`document.documentElement.style.colorScheme = ...` — but **only when
`theme === 'default'`**. For `ops-dark`/`glass` the decorator clears any
inline override (empty string) so their own scheme-locked stylesheet rule
applies unimpeded — inline style beats stylesheet, so leaving it set would
have silently broken the scheme lock.

Three independent Storybook axes: `theme` (default|ops-dark|glass),
`astryxTheme` (stock preset: neutral|stone), `astryxScheme` (Astryx-internal
dark|light, meaningful only under `theme=default`).

## Typography audit (Phase 8E) — the serif leak, root-caused

Live audit (real computed-`font-family` DOM walk, not eyeballed) found two
categories of unintended serif, both resolving to bare `Times` — the
browser's raw UA default, not any font Astryx or this project ever chose:

1. **Astryx-internal elements with no font class of their own**: `Badge`'s
   label span (StatusTag), `MetadataList`'s `<dt>` (EntityHeader's
   attribute labels), `ConfidenceMeter`'s label/value spans, `Blockquote`'s
   own text (Recommendation). Astryx applies `--font-family-body` only via
   its own scoped `.astryx-text`/`.astryx-heading` classes (confirmed by
   reading `astryx.css` directly — `--font-family-body` itself is a
   correctly sans-serif stack, `Figtree`/`Nunito Sans`/system-ui, nothing
   serif anywhere in Astryx's own CSS) — components that don't wrap their
   text in one of those two classes get nothing, and fall through to the
   browser default.
2. **This project's own hand-rolled SVG `<text>`**: `ConcentrationMap`,
   `EntityGraph`, `GeoPanel`, `chartCraft.tsx`'s `TabularTick` (used by
   `bar-series`/`time-series`) — none ever set `font-family` at all.

Root cause for both: this project's own `:where(html, body)` canvas rule
(theme.default.css, applies globally regardless of active theme via late
`var()` resolution — see "Canvas" above) set `background`/`color` but never
`font-family`, so nothing in the cascade ever supplied a sane default for
anything Astryx's own scoped classes didn't already cover.

Fix: three new semantic tokens, identical across all three registered
themes since typeface isn't a ◆ per-theme register (bridging
`tokens.base.css`'s `--font-ui`/`--font-data`/`--font-voice` primitives):
`--face-ui` (labels, UI chrome), `--face-data` (numerals/values, always
paired with `tabular-nums`), `--face-voice` (serif, Crimson — the agent's
interpretive prose only: text-block, recommendation; three-voice ◆ ruling,
node-vocabulary.md principle 2). `--face-ui` added to the existing
`:where(html, body)` rule closes category 1 for free, zero component
changes. Category 2 needed explicit `fontFamily` on every raw SVG `<text>`
element found (component changes, since SVG doesn't get a free ride from
the html/body default the way normal DOM text does when the split between
UI/data faces matters per-element).

## Universal list-row hover (`astryx-list-item`, `--color-overlay-hover`)

Astryx's `ListItem` only applies its own `:hover` background when the row
is genuinely interactive (`onClick`/`href` present — confirmed by reading
`Item.tsx`: the `interactive` stylex class, which is what actually carries
the `:hover` rule, is conditionally applied based on those two props, never
unconditionally). A List/ListItem with no defined per-row action — Data
Sources' "Connected" rows, some Entities/Watchlist rows — never gets that
class and so never shows a hover background, even though it's visually
indistinguishable from a hoverable row otherwise. Architect-reported live:
"we should have a hover state for all lists... while all should have."

Fix, theme.default.css only (unconditional/resolves-late, same reasoning
as the canvas rule above — one rule covers every registered theme):
targets `.astryx-list-item`, the stable class List's own "Theming" doc
table names as its intended override hook (`themeProps('list-item')`,
always applied regardless of interactivity), setting `background-color:
var(--color-overlay-hover)` on `:hover`. `--color-overlay-hover` itself is
Astryx's own variable — consumed as-is here, not bridged or reassigned,
same "direction A" reasoning as typography/motion: it already resolves
correctly per Astryx's own stock-theme + `color-scheme` pinning regardless
of which Meridian theme is active. Excludes `[aria-selected='true']`
(Astryx's own `.selected` class has lower specificity than this rule's
class+pseudo-class+hover, and would otherwise be visually overridden by
the plain hover background on the currently-open investigation's row —
found by reasoning through CSS specificity before shipping, not by a live
regression) and `[aria-disabled='true']` (already unreachable by `:hover`
via Astryx's own `pointer-events: none` on disabled items; excluded here
too so the rule states that guarantee rather than silently depending on
it).

## Artifact stack Card background (`--surface-0` + outline)

Phase 1 direct feedback: "the background color should be the same as the
composer background." Implemented using `--surface-3` (popover level).

Phase 2 revision (2026-07-29): "artifacts pane should match the workbench
background with outline only, not a raised surface." The popover level
creates visual separation from the workbench in dark schemes (dark-default's
`#111112` body vs `#28292C` popover; ops-dark's `.16` L vs `.26` L; glass's
`transparent` vs `.70` alpha). Intent is visual containment (outline only),
not surface elevation.

Fix, scoped to this one Card instance only (not a global theme rule, since
other default-variant Cards elsewhere in the app are correctly using the
card-level surface, not the workbench level) — `ArtifactStack.module.css`:
`.artifactCard:global(.astryx-card)[data-variant='default'] { background-
color: var(--surface-2); border: 0 solid var(--edge); }`. Specificity
deliberately matches Astryx's own `.astryx-card[data-variant="default"]` rule
exactly (class+class+attribute vs. class+attribute) so it reliably wins
regardless of import order, no `!important` needed.

**Phase 3 reversal (2026-08-02, direct feedback: "instead of outline make
it next surface level from bg, same for artifact pane")**: the Phase 2
"outline only, not a raised surface" ruling above is superseded — the
pane is now a raised surface again, one step above its ambient
background. What "ambient background" means changed too, in the same
order: content area was moved to match the sidenav (`--surface-0`, see
this file's own "Content area" theme-file entries), so one step up is now
`--surface-1`, not the workbench-level `--surface-0` Phase 2 specified.
Fix: `.artifactCard:global(.astryx-card)[data-variant='default'] {
background-color: var(--surface-1) }` — border dropped (no longer needed
once there's real background contrast, same as Astryx's own default-variant
Card relying on fill alone). `EntityDetailPage.module.css`'s `.detailCard`
got the identical reversal in the same order, for the same reason.

## Composer shadow removal (`astryx-chat-composer`)

Direct feedback: "the composer should not have shadow." Confirmed live via
computed styles before touching anything — `ChatComposer`'s own root
carries a real 3-layer `box-shadow` unconditionally (`themeProps('chat-
composer', {density})` in its own source, not guessed), on every instance
(the landing composer, the chat-mode `ChatBar` dock) regardless of state.

Fix, `theme.default.css`, unconditional/resolves-late (same reasoning as
the two rules above it — one rule covers every registered theme since
this removes a shadow rather than setting a themed color value, so there's
no per-theme value to bridge): `.astryx-chat-composer { box-shadow: none }`.

## Composer surface separation (`--color-border-emphasized`)

Direct feedback: "on light mode there's no bg for composer, or same as bg
underneath it." Confirmed live via computed styles, `shell-frame--default`
story, both `astryxScheme` values, before touching anything: the
composer's filled surface (`.astryx-chat-composer > div`, the same element
targeted by the shadow-removal rule above) resolves to Astryx
theme-neutral's own `--color-background-popover: light-dark(#ffffff,
#1b1b1b)`, painted directly against `:where(html,body)`'s
`--color-background-body: light-dark(#f1f1f1, #1b1b1b)` with no
intervening surface — a ~6% lightness gap in light scheme, and the exact
same value in dark scheme (`#1b1b1b` = `#1b1b1b`, literally invisible).
Previously masked by the composer's own box-shadow, removed above per
earlier direct feedback — the shadow was the only separation this pairing
ever had; removing it exposed this gap.

This is a `default`-theme-only gap in the narrow sense checked here
(composer fill vs. body/`--surface-0`): `ops-dark`/`glass` don't reuse
Astryx's stock popover/body pass-through — they define their own
`--surface-0..3` oklch scale and reassign `--color-background-*` to point
at it (`theme.ops-dark.css`/`theme.glass.css`), giving every level real
tonal distance by construction (confirmed live: `ops-dark`'s composer
resolves to `oklch(.26 .015 250)` against a `.16` body, `glass` the same
scale at `.7` alpha — both well-separated from the body).

**This was answering the wrong comparison, though** — the composer's
actual immediate background is `--surface-1` (AppShell's elevated content
backdrop), not `--surface-0`/body. Checked against the right baseline,
`ops-dark`/`glass` were two steps up (`--surface-3`/popover), not one —
see the "Correction" under the surface-separation entry further down for
the fix.

Fix, `theme.default.css`, scoped to `[data-theme='default']` only (not
unconditional like the two rules above it, since this one addresses a gap
specific to Astryx's own stock pass-through, not something true of every
theme): `[data-theme='default'] .astryx-chat-composer > div { border: 1px
solid var(--color-border-emphasized) }`. `--color-border-emphasized`
(`light-dark(#d4d4d4, #525252)`) consumed as-is, unbridged, same
"direction A" reasoning as `--color-overlay-hover` elsewhere in this file
— Astryx's own variable, not a new Meridian color. `--edge`
(`--color-border`, `light-dark(#ebebeb, ...)`) was checked first and
rejected: too close to the popover white to read as a real boundary.
Verified live: both `astryxScheme` values now show a visible composer
edge in `default`; `ops-dark`/`glass` computed styles unchanged at the
time (`border-width: 0px`, confirmed via `getComputedStyle`) — superseded
below, this claim no longer holds.

**Correction (2026-08-02, direct feedback: "composer should be 1 step
more in surface layer than the bg it's on, on all themes")**: the "no fix
needed" claim above was wrong on its own terms. `ops-dark`/`glass` were
never actually AT surface+1 — Astryx's unstyled `ChatComposer` resolves
this element to `--color-background-popover` (`--surface-3` in both
themes, this file's own mapping table above), while the composer's
ambient background (AppShell's default `elevated` variant, Frame.tsx
never overrides it) is `--surface-1`. That's surface+2, not surface+1 —
it read as "already separated" because surface+2 is *more* separated than
needed, not because it was the right amount. Fix, `theme.ops-dark.css`
and `theme.glass.css`, unconditional within each theme (both have real
tonal/alpha distance between adjacent surface tiers by construction, so
the plain semantic token works without an off-scale substitute):
`.astryx-chat-composer > div { background-color: var(--surface-2) }`.
`default` unchanged — its own `--color-background-gray` fix above stands,
since Astryx's stock light palette still collapses every raised-surface
level to identical white (unrelated to this correction, a stock-theme
limitation this file already documents), so the off-scale token remains
the only way to get real separation there.

**Follow-up direct feedback, same day**: "should be also surface color not
just outline" — a border alone read as an outline around an otherwise
still-white/still-invisible fill, not a distinct surface. Re-checked
Astryx's own background scale for anything else that could stand in for
`--color-background-popover` with genuinely more separation: every
"raised surface" level theme-neutral exposes — `--color-background-
surface`, `--color-background-card`, `--color-background-popover` — is
the identical `#ffffff` in light scheme (confirmed via the same theme.css
grep as above), so no pass-through *level* swap could ever fix this; the
gap is in Astryx's stock light-scheme palette itself, not in which level
we picked. The one Astryx neutral fill that isn't pinned to that same
white is `--color-background-gray` (theme-neutral's badge/tag-family
neutral, `light-dark(#e5e5e5, #FFFFFF1A)` via `--color-neutral`) — a flat,
genuinely distinct gray in light scheme, a visible translucent-white tint
over the dark body in dark scheme. Semantically it's borrowed from
Astryx's colored-badge-background family (red/orange/.../gray all live in
that same block) rather than a general elevated-surface token, but it's
still consumed as-is/unbridged, no new Meridian color, same precedent as
every other rule in this section.

Fix: added `background-color: var(--color-background-gray)` to the same
`[data-theme='default'] .astryx-chat-composer > div` rule above, alongside
(not replacing) the existing border — the two now read together as a
tinted panel with a defined edge, rather than either alone. Verified live:
both `astryxScheme` values of `default` show a visibly filled, bordered
composer distinct from the page; `ops-dark`/`glass` unaffected (rule still
scoped to `[data-theme='default']`, confirmed via `getComputedStyle`).

## Item hover, all rows (`astryx-item`)

Direct feedback (2026-07-20), Discover page: "all should have hover even
if no source to click," referring to the discovery-strip rows built on
Astryx's `Item` primitive. Same gap the list-item hover rule above
already documents and already fixes for `List`/`ListItem`: `Item` only
applies its own `:hover` treatment when given `onClick`/`href`, confirmed
in Astryx's own source, not guessed — most Discover-strip rows (anything
without a real investigation intent) carry neither.

Fix, `theme.default.css`, unconditional/resolves-late, identical
reasoning to the list-item rule immediately above it in that file — one
rule covers every theme: `.astryx-item:hover:not([aria-disabled='true'])
{ background-color: var(--color-overlay-hover) }`. Same variable, same
"consumed as-is" direction-A reasoning, not a new token. No
`[aria-selected]` exclusion needed here (unlike list-item) — `Item` has
no selected-state concept in this codebase's usage.

## Price delta indicators (`--delta-up`, `--delta-down`)

Direct feedback (2026-07-30), Discover Assets: "can't see clear red or
green down/up for 24h % and 7d %" in the asset table across themes. The
issue: Astryx's generic `--color-success`/`--color-error` (mapped to
`--accent-ok`/`--accent-alert`) have moderate saturation, insufficient
for small icon + text in data tables. Small deltas need higher perceptual
weight.

Solution: two new semantic tokens, `--delta-up` (positive, green) and
`--delta-down` (negative, red), with elevated chroma for visibility in
compact tables:

- `theme.default.css` (direction A): maps to Astryx's own
  `--color-icon-green` and `--color-icon-red` (higher saturation than
  the generic success/error pair, by Astryx's own design).
- `theme.ops-dark.css` and `theme.glass.css` (direction B): use oklch
  values with chroma +.11 vs. the generic accent pair (`--delta-up:
  oklch(.78 .26 165)` vs. `--accent-ok: oklch(.76 .15 165)`; `--delta-down:
  oklch(.72 .29 25)` vs. `--accent-alert: oklch(.68 .19 25)`), proven via
  live Discover page in all three themes (2026-07-30).

## Tooltip text color (`.astryx-tooltip` → `--surface-1-solid`) — 2026-08-07

Astryx's Tooltip is an *inverted* surface: it paints its chip in the primary
ink color and its text in a surface color. That is correct while surfaces are
opaque — and it silently broke when the glass themes gave `--surface-1` a .40
alpha, because the tooltip's own TEXT then inherited that alpha. Measured
live on a real rendered tooltip, not inferred: `color: oklch(.19 .015 250 /
.4)` on `background: oklch(.93 .01 250)` — 40%-transparent dark ink on a light
chip, which is exactly the "tooltip on dark mode text too pale" reported.

Override: `.astryx-tooltip { color: var(--surface-1-solid); }`, unconditional,
in all four theme files. Original value: whichever surface variable Astryx
maps its inverted text to (StyleX-generated, not greppable as a literal —
resolved by reading the live computed value). New value: the alpha-free twin
of the same surface, so the tooltip's text is fully opaque in every theme
while keeping Astryx's intended inversion.

Same root cause as a pinned-table-column seam fixed in the same change (the
pin itself was removed 2026-08-07, per direct feedback — Asset column no
longer sticky, so that specific symptom no longer applies): a consumer that
required an opaque surface silently inheriting a translucent one once glass
landed. `--surface-1-solid` exists to make that requirement explicit rather
than assumed.

## Neumorphic shading on `.astryx-list-item`/`.astryx-item`/`.astryx-button` — 2026-08-07

Cross-theme addition, direct order ("very subtle shadows on buttons and
main pane," Linear reference). `--shading-raised` (tokens.base.css: paired
inset box-shadows, light-top/dark-bottom) applied via `box-shadow` on:
- `.astryx-list-item[aria-selected='true']:not(:hover)` — selected-row cue,
  distinct from the existing hover rule (a flat `background-color` wash).
- `.astryx-button:not(:disabled)` — all enabled buttons, including tab/chip
  controls. Sidebar ghost controls opt out through `Sidebar.module.css`;
  their existing Astryx ghost variant supplies the hover treatment.

Neither class carries its own `box-shadow` today (confirmed live via
`getComputedStyle` before adding — `box-shadow: none` on both prior to this
change), so this is additive, not an override of an existing Astryx value.
Original value: none. New value: `var(--shading-raised)` on enabled buttons,
themed per-file (near-zero in the glass themes deliberately — see
theme.glass.css's own comment for why stacking this on an already-translucent
surface reads as mud). The default and glass-light hairline-ring overrides
retain the same enabled-button scope. The sidebar's more specific ghost
selector removes only its utility-button shadows (2026-10-29 correction).

## `#astryx-app-shell-main` side-edge glow — shipped 2026-08-07, removed 2026-08-08

`--edge-glow` added a paired soft box-shadow to AppShell's stable content-area
id, meant to reproduce a "light kind of thing" on the sidebar/content
boundary reportedly visible in a Linear reference screenshot. Retired the
next day after re-examining the same screenshot: that panel has no visible
sidebar/content seam at all — it reads as one continuous surface, and the
only edges present in the reference are around its floating AI panel (a
distinct pattern, not a divider). No override remains here; this element is
back to carrying only its background-color rule.

## SideNav footer-wrapper border-top — 2026-08-08

Astryx's `SideNav` wraps the `footer` prop in its own internal div (a
StyleX-compiled class with no stable name to select — the third direct
child of `.astryx-side-nav`). That wrapper carries a hairline `border-top`
in its own compiled output, confirmed live via `getComputedStyle` before
touching anything (`rgba(255,255,255,.1)`, present in every theme). No
`SideNav`/`footer` prop suppresses it (checked Astryx's own docs).

Override: `:global(.astryx-side-nav) > div:has(> .footerStack) { border-top:
none; margin-bottom: var(--space-16); }` in `Sidebar.module.css`, anchored to
the stable `.astryx-side-nav` class (already used elsewhere in this
codebase) rather than the unstable atomic classes, reaching the actual
wrapper via `:has()` from the one child class we control. First draft of
this rule wrote `.astryx-side-nav` as a bare selector inside a CSS Module —
CSS Modules scope every bare class by default, so it silently became a
locally-hashed class matching nothing on the real page (confirmed via
inspecting the compiled stylesheet: the selector had been rewritten to
`._astryx-side-nav_HASH`). Fixed with `:global(...)`. Worth remembering:
any global/Astryx class referenced from inside a `.module.css` file needs
`:global()` explicitly, or the module loader silently defeats it.

## `--shadow-low` (SegmentedControlItem selected-state drop-shadow) — 2026-08-15

Direct feedback: safe-one's period-selector (`SegmentedControlItem`'s
selected pill) reads with "too strong a shadow, doesn't feel like
neo-morphism." `SegmentedControlItem.tsx` applies `box-shadow:
shadowVars['--shadow-low']` unconditionally on its selected state; Astryx's
own default (`tokens.stylex.ts`) is `light-dark(rgba(0,0,0,.1),
rgba(0,0,0,.2))` — a real cast-shadow weight, not a neo-morphic lift, and no
theme file had ever overridden it before this entry (confirmed via grep).

Only safe-one was flagged (the other 4 themes' own screenshots were never
raised as an issue), but `lint-theme-parity.mjs` requires any token defined
in one theme to be defined in all five — so `--shadow-low` is now defined
everywhere: `default`/`ops-dark`/`glass`/`glass-light` each get Astryx's own
literal default value for their own color-scheme branch (a pass-through,
zero visual change), while `safe-one` gets a genuinely softer value (`0px 1px
1px oklch(0 0 0 / .12), 0px 1px 4px oklch(0 0 0 / .12)` vs. Astryx's `0px 1px
1px .1, 0px 2px 8px .1/.2`) — same restraint register as safe-one's own
already-existing `--shading-light`/`--shading-dark` comment ("this theme's
cards are thin-bordered + subtly blurred, not neumorphic").

## `--delta-up-bg`/`--delta-down-bg` (new semantic tokens, muted large-area delta fills) — 2026-08-16

Direct feedback: `AnalystConsensus`'s bearish/bullish bar segments, colored
`--delta-up`/`--delta-down` per the prior day's own ruling, read as "too
strong contrast" — the architect asked whether they were using tokens at
all (yes) and suggested matching the same background shade already used by
the Bullish/Bearish tag chips (`KeyIssuesCard`'s `Badge` components).

Root cause: `--delta-up`/`--delta-down` are tuned for small text/line
legibility (price-table deltas, `TrendChart`'s own line stroke) — full
saturation, opaque. `Badge`'s own `variant="green"`/`variant="red"` instead
read from Astryx's `--color-background-green`/`--color-background-red`
(`tokens.stylex.ts`: `light-dark(#24BB5E33, #24BB5E33)` /
`light-dark(#E3193B33, #E3193B33)` — the base hue at ~20% alpha) paired with
a separate, brighter `--color-text-green`/`--color-text-red` for the label
text — a genuine two-tier system, confirmed by reading `Badge.tsx`'s source
before adding anything.

New tokens added to close the same gap for this app's own components (not
every large fill should reach into Astryx's own background variable
directly — `default` theme does, since it's the pure-pass-through theme,
but the other 4 author their own oklch `--delta-up`/`--delta-down` and need
their own muted companion, not Astryx's fixed hex):

- `default`: `--delta-up-bg: var(--color-background-green)`,
  `--delta-down-bg: var(--color-background-red)` — direct pass-through,
  same posture as every other token in that file.
- `ops-dark`/`glass`/`safe-one`: `--delta-up-bg: oklch(.78 .26 165 / .2)`,
  `--delta-down-bg: oklch(.72 .29 25 / .2)` — same hue/chroma/lightness as
  each theme's own `--delta-up`/`--delta-down`, alpha dropped to `.2`
  (matching Astryx's own ~20% ratio).
- `glass-light`: `--delta-up-bg: oklch(.52 .19 165 / .2)`,
  `--delta-down-bg: oklch(.50 .22 25 / .2)` — same darkened light-scheme
  hue as that theme's own `--delta-up`/`--delta-down`, same `.2` alpha.

`AnalystConsensus.tsx`'s `SEGMENT_TOKENS` updated to consume `-bg` variants
for its bearish/bullish segments; neutral stays `--viz-2`, unchanged.

## `--tint-subtle`/`--tint-strong` (new semantic tokens, color-agnostic strength scale) — 2026-08-17

Direct feedback on `TrendChart`'s own area-fill gradient and glow (both
already `--delta-up`/`--delta-down`-colored per earlier entries above):
"subtler red/green (chart gradient and glow), this should be a token
value... strength alpha % of any color that we use for glow... should be
a token subtle/neutral/strong... could combine with any color in palette
green/red/theme accent."

Root gap: `glow.module.css`'s own glow had `opacity: var(--opacity-40)`
hardcoded directly on `.root::before, .root::after` — no per-instance
override existed the way `--glow-color` already had one. `TimeSeries.tsx`'s
own area-fill gradient had an even more literal problem: `stopOpacity={0.35}`,
a raw magic-value number with no token backing it at all (found while
implementing this, fixed along the way — not a separate, unrelated cleanup).

New primitive step: `--opacity-20` (`tokens.base.css`) — the existing scale
jumped `.12 → .40` with no real half-step; a genuine ~50% cut from `.40`
needed a value that didn't already exist.

New semantic pair, identical across all 5 theme files (a structural
opacity relationship, not a color — same posture as `--shadow-low`'s own
"all three panes get the same floor" precedent, just for tint strength
instead of a pixel value):
- `--tint-strong: var(--opacity-40)` — today's unchanged glow/gradient
  weight, the default for every existing consumer.
- `--tint-subtle: var(--opacity-20)` — the new ~50%-cut option.

Wiring: `glow.module.css`'s `.root` gained `--glow-strength: var(--tint-strong)`
as its own default (settable per-instance exactly like `--glow-color`
already is — no existing consumer's rendering changes unless it opts in).
`TrendChart.tsx` sets `--glow-strength: var(--tint-subtle)` alongside its
existing `--glow-color` override. `TimeSeries.tsx`'s gradient stop reads
`var(--tint-subtle)` via `style={{ stopOpacity: ... }}` (SVG's
`stop-opacity` presentation attribute accepts CSS custom properties
through `style`, not through the numeric `stopOpacity` JSX prop) — scoped
to `bleed` mode only; every other `time-series` usage keeps its original
literal `0.35`, untouched, since only the Entity Detail chart was asked
to change.

`KeyIssuesCard`'s own bullish/bearish glow is UNCHANGED — still
`--tint-strong` (the new default), since only the chart's own glow/
gradient was reported as too strong, not that pane.

## theme.default.css — `--edge` / `--color-border` override (2026-10-04)

Direct feedback: borders "too strong," target the hairline register of
Linear / ElevenLabs / Shopify. The installed `theme-neutral@0.1.4` ships
`--color-border: light-dark(#ebebeb, #FFFFFF1A)` (read from the package's own
`dist/theme.css`) — 10% white in dark mode, a visible frame on every card,
tab and pill. The table row above is stale against that package.

- `--edge` is now authored in `theme.default.css`'s `:root`:
  `light-dark(oklch(0 0 0 / .08), oklch(1 0 0 / .06))`. Second deliberate
  exception to the file's pass-through rule, after `--accent-signal`.
- `--color-border: var(--edge)` under `[data-theme='default']` (direction B
  for this one variable) so Astryx's own chrome — Button outlines, tabs,
  inputs — softens in step with our panels instead of keeping the stock
  value beside them. Scoped to the attribute selector, not `:root`, so it
  can't leak into a theme that leaves `--color-border` unmapped.

## theme.default.css — authored surface ladder (2026-10-08)

Direct order: adopt the dev-tool depth register of cmux / Devin / Notion
Calendar — very subtle surface steps, very subtle separators. Values measured
from the reference screenshots (sRGB, of 255): recessed chrome 24–25, main
pane 30–31, raised 32–37, inputs 42–43, separators 43–44 on 30. Astryx
theme-neutral's stock dark ladder jumped 27 → 38 in a single step.

- `--surface-0..3` authored in `:root` with `light-dark()`, achromatic OKLCH
  derived via neutral L ≈ ∛(linear luminance): dark .213 / .235 / .252 / .281
  (≈25 / 30 / 34 / 41), light .973 / .991 / 1 / 1. `--surface-1-solid`
  follows `--surface-1`. Measured live after the change: dark canvas 25,
  pane 30, raised card 34, composer 43, divider 41 on 30.
- `--edge` softened again: `light-dark(oklch(0 0 0 / .06), oklch(1 0 0 / .05))`.
- Direction B under `[data-theme='default']`: `--color-background-body /
  -surface / -card / -popover` → `--surface-0..3`, and
  `--color-background-gray` → `light-dark(oklch(.96 0 0), oklch(.29 0 0))`,
  so Astryx's own chrome (sidenav, Card, popovers, chips) steps on the same
  ladder. The composer uses `--surface-2` (white) in light — a recessed grey
  input vanished on the grey canvas — and `--color-background-gray` in dark.
- The pass-through table above is now historical for these rows; together
  with `--accent-signal` and `--edge`, default is effectively an authored
  neutral theme that still inherits Astryx's ink and status colours.

## Functional colours toned down — all five themes (2026-10-08)

Direct feedback: red/green read "almost neon." `--delta-up/-down` ran at
OKLCH chroma .26/.29 in ops-dark, glass and safe-one — outside sRGB, so the
browser clipped them to maximum saturation. One softened scale now applies
everywhere (hue and lightness kept, chroma roughly halved, all in-gamut):

- Dark: up `.74 .13 160`, down `.68 .15 25`, ok `.74 .11 160`,
  alert `.66 .15 25`, warn `.76 .11 75`; `-bg` fills at 16% alpha.
- Light: up `.52 .11 160`, down `.53 .15 25`, ok `.52 .10 160`,
  alert `.54 .15 25`, warn `.58 .11 75`; `-bg` fills at 14% alpha.

`theme.default.css` now authors these with `light-dark()` instead of passing
through `--color-error / -warning / -success / -icon-green /
-background-error-inverted / -background-green / -background-red`. Astryx's
own status variables are untouched (its badges keep their own colours).
WCAG contrast, computed: dark 5.0–8.1:1 on panes, light 5.0–5.7:1 on white.

## Ink, light surfaces, text roles — all themes (2026-10-12)

Direct order, Perplexity Finance as the reference (measured: primary 222,
unselected tab 182, body/secondary 154, meta 122–126, of 255).

- Ink, dark (ops-dark, glass, safe-one, default-dark): primary .89 (was .93;
  default-dark was Astryx neutral's near-white), secondary .67, muted .56.
  Light (glass-light, default-light): primary .30, secondary .52, muted .66.
  default now authors `--ink-*` with `light-dark()` and routes
  `--color-text-primary / -secondary / -disabled` → `--ink-*` under
  `[data-theme='default']` (direction B), matching the four ◆ themes.
- Light surfaces, three tiers (Ondo-style): near-white page, grey container
  tray (`--surface-1` / `--pane-surface`: page panes, artifact card,
  composer), white inner cards (`--surface-2` painted on panelFlat). default
  light (revised same day, direct feedback): page white matching the inner
  cards, tray takes the old page value — 1 / .995 / 1. glass-light: canvas
  .995→.985, tray .965, cards white at .92 alpha.
- Text roles (unscoped rules in theme.default.css, all themes): regular-
  weight body text → secondary via `--color-text-primary` re-pointing,
  selected by Astryx's compiled default-weight class `xxovm9e` (and
  `x1sodnla`, explicit normal) — package-scoped to @astryxdesign/core 0.1.4,
  fails soft to primary if an upgrade renames it. Titles and key values pass
  an explicit weight and stay primary. Inactive nav items and unselected
  toggle tabs/chips → secondary. Composer's approval-mode trigger →
  secondary (ApprovalModeMenu.module.css). KeyIssuesCard topic now
  `weight="medium"` so it stays a primary title.

## Composer elevation + glass-light white page (2026-10-12)

- `--elevation-raised` (new semantic, all five themes): two-layer drop
  shadow built from colourless geometry primitives `--shadow-geo-contact`
  / `--shadow-geo-lift` (tokens.base.css), tint per theme/scheme. Applied
  with an inset `--edge` ring to the composer body
  (`.astryx-chat-composer > div:has([contenteditable='true'], textarea)`),
  replacing Astryx's stock `--shadow-low` / `--shadow-med` pair that the
  earlier blanket `box-shadow: none` removed.
- glass-light: `--canvas-backdrop` flat white (pools dropped), equal to the
  inner cards; tray (`--surface-1`, `--surface-1-solid`, `--pane-surface`)
  moved to the old page tone .99 .003 250; panelFlat borderless.

## Trail borders + glass-light card border restored (2026-10-12)

- Sources card (`SearchResultsCard.module.css`, Astryx Card `muted`) and the
  step-row check circles (`StepRow.module.css`) gain a `--edge` hairline —
  the muted variant's own border is transparent, and the check had no circle.
  Every theme (the hairline is `--edge`, theme-aware).
- glass-light: panelFlat inner cards bordered again (`--edge`); tray
  (`--surface-1`, `-solid`, `--pane-surface`) .99 → .972 for a stronger tint.

## Default light page-pane tray (2026-10-12)

- default `--pane-surface`: light `oklch(.985 0 0)` (was `--surface-1`, .995),
  dark unchanged. Composer and other `--surface-1` users untouched.

## Default light warm cream + pane tray, title fade, carousel fade (2026-10-12)

- default light surfaces: page/cards (`--surface-0/2/3`) `oklch(.992 .004 85)`
  (very faint warm stone — dark mode is achromatic, so there was no warm
  direction to copy), composer `--surface-1` `.996 .003 85`, page-pane tray
  `--pane-surface` `.968 .006 85`. Dark unchanged.
- `--pane-surface-solid` (new, all five themes): opaque twin of
  `--pane-surface`; PageShell's `--pane-title-bg` now derives from it instead
  of `--surface-1-solid`, so the sticky title fade matches the pane. Glass
  themes point it at their `--surface-1-solid` (no visual change there).
- Discover strips Carousel: Astryx's ~4px mask fade widened to `--space-48`
  via its compiled fade classes (EntityDiscoveryStrips.module.css).

## Six token refinements — default theme (2026-10-14)

- Recent sidebar status dots: 0.45 opacity, scoped via wrapper span
  (`RecentSection.module.css`, Astryx's real stable class is
  `astryx-statusdot`, not `astryx-status-dot`).
- Artifact pane Card and its sticky title bg: `--surface-1`/`-solid` →
  `--pane-surface`/`-solid`, same page-pane-card fill Discover's own pane
  uses (`ArtifactStack.module.css`).
- Unselected tab/chip color: no change — `.astryx-toggle-button-group
  .astryx-button[aria-pressed='false']` (written 2026-10-12) already covers
  Entity Detail's tabs; confirmed live (unselected `--ink-secondary`,
  selected `--ink-primary`).
- Discover card hover: `--surface-hover`, matching the table row's own
  treatment exactly (`EntityAssetGrid.module.css`) — Astryx's `ClickableCard`
  ships its own unbridged hover overlay, same gap class the table row fix
  already closed.
- Ghost icon buttons (`astryx-button[data-variant='ghost']`): default color
  `--ink-secondary`. An icon signaling its own active state sets `Icon`'s
  `color` prop directly (ChatPaneControl's open state, WatchToggleButton's
  watched state), which wins by specificity — unaffected.
- `--accent-signal`: recolored off the blue family to a muted limestone/lime
  hue (~100° OKLCH). Softened same-day follow-up ("less strong, too dark"):
  `light-dark(oklch(.58 .05 100), oklch(.80 .045 100))` (was L=.50/C=.06
  light, L=.80/C=.10 dark) — light ~4.2:1 against the page/card (clears
  AA's 3:1 graphical floor with room), dark ~9:1 against the dark surface.
  Drives ring-chart, TrendChart, confidence-meter, bar-series.

## Card hover double-dark fix + tooltip scoping (2026-10-14)

- `EntityAssetGrid.module.css`: the same-day `--surface-hover` card-hover fix
  was compositing on top of `ClickableCard`'s own `::after` hover overlay
  (Astryx's unbridged `color-mix(in srgb, currentColor 5%, transparent)`),
  roughly doubling the table row's single-layer darkness. The `::after`
  overlay is now neutralized to transparent on hover, so `--surface-hover`
  is the only paint, matching the table exactly.
- `.astryx-tooltip` (native Astryx tooltip chip text color): `theme.default.css`
  and `theme.glass-light.css` both carried an UNSCOPED copy of this fix
  (every other theme file scopes its own copy under `[data-theme='X']`).
  Two equal-specificity unscoped rules meant load order decided which one
  won globally, across every theme — both happened to compute the same
  value, so it was invisible in testing, but a silently order-dependent
  duplicate is a real bug. Both now scoped (`[data-theme='default']` /
  `[data-theme='glass-light']`), matching every sibling theme file.

## User theme overlay (2026-10-20)

`theme.user.css` is an overlay on the default theme, not a sixth theme file:
`:root[data-theme='default'][data-user-theme][data-user-scheme=…]` re-points
`--surface-0..3`, `--surface-1-solid`, `--pane-surface(-solid)`,
`--ink-primary/-secondary/-muted`, `--accent-signal`, `--edge`, `--viz-1..6` and
the Astryx bridge value `--color-background-gray`, all derived in OKLCH from
`--user-hue` / `--user-chroma` (preset ids set both; `custom` sets hue inline
from the slider). Lightness ladders are the default theme's own measured
values per scheme, so contrast is unchanged — only hue moves. Deliberately NOT
derived: `--accent-alert/-warn/-ok`, `--delta-*` (red/green carry meaning,
principle 8). `lint-theme-parity.mjs` checks the overlay only overrides tokens
default defines. Applies only while `data-theme='default'`.

## Selected fill (2026-10-24)

New semantic token `--surface-selected` in all five themes (default
`light-dark(oklch(0 0 0 / .045), oklch(1 0 0 / .06))`, glass-light
`oklch(.24 .012 250 / .05)`, the three dark themes `oklch(1 0 0 / .06)`).
Unscoped rule in theme.default.css points the selected ToggleButton
(`[aria-pressed='true']`) and the current SideNav row (`[aria-current='page']`)
at it — replacing Astryx's own pressed overlay (10%) and nav-current fill
(6% light / 10% dark). Reference: Attio's selected pill/row ≈ 4–5%.

## Hover scale (2026-10-24)

`--surface-hover` is now authored per theme (default `light-dark(oklch(0 0 0 /
.025), oklch(1 0 0 / .035))`, glass-light `oklch(.24 .012 250 / .03)`, dark
themes `oklch(1 0 0 / .035)`) and bridged INTO Astryx: `--color-overlay-hover:
var(--surface-hover)` in every theme's own block (direction B, was Astryx's
5%). New `--surface-selected-hover` (6.5% light / 8.5% dark) for hovering a
selected toggle or the current nav row, with `background-image: none` so
Astryx's background-image hover overlay can't stack on it. Resulting ladder:
hover < selected < selected+hover, one paint layer each.

## theme.default.css owns its palette — direction B complete (2026-10-25)

Direct order: default stops being a pass-through theme; Astryx theme-neutral
keeps supplying structure (type, spacing, radii), default supplies every
colour. Supersedes this file's "theme.default.css (pass-through, direction A)"
table, which was already historical row by row (surfaces 2026-10-08, ink
2026-10-12, edge 2026-10-04, accent-signal 2026-08-30). Default is now
direction B like the four owned themes.

Inventory method: live, in the Frame story — every stylesheet rule reading a
`--color-*` variable whose selector matches a rendered element, across every
nav page and ⌘K, light and dark (script kept out of the repo, one-off).

Added to default's `[data-theme='default']` block (stock theme-neutral values
light / dark, hex as published by Astryx — logged here, never in CSS):

| Astryx variable | Now | Stock (light / dark) |
| --- | --- | --- |
| `--color-icon-primary` | `--ink-primary` | `#171717` / `#fafafa` |
| `--color-icon-secondary` | `--ink-secondary` | `#737373` / `#a3a3a3` |
| `--color-icon-disabled` | `--ink-muted` | `#a3a3a3` / `#525252` |
| `--color-accent` | `--ink-primary` | `#262626` / `#ebebeb` |
| `--color-text-accent` | `--ink-primary` | `#262626` / `#ebebeb` |
| `--color-icon-accent` | `--ink-primary` | `#262626` / `#ebebeb` |
| `--color-on-accent` | `--surface-0` | `#ffffff` / `#171717` |
| `--color-text-gray` | `--ink-primary` | `#262626` / `#e5e5e5` |
| `--color-border-emphasized` | `oklch(0 0 0 / .16)` / `oklch(1 0 0 / .16)` | `#d4d4d4` / `#525252` |
| `--color-accent-muted` (input focus-within ring, muted fill) | `--surface-selected` | `#f1f1f1` / `#262626` |
| `--color-track` (Switch/Slider/progress track) | `--color-border-emphasized` | core default `#CCD3DB` / `#5A5E66` (cold blue-grey) |
| `--color-skeleton` | `oklch(0 0 0 / .08)` / `oklch(1 0 0 / .1)` | `#ebebeb` / `#525252` |
| `--color-error`, `--color-icon-red` | `--accent-alert` | `#a50c25` / `#ffc6c1`; `#89001a` / `#ff9e97` |
| `--color-warning` | `--accent-warn` | `#745b00` / `#fdcf4f` |
| `--color-success` | `--accent-ok` | `#007004` / `#9fe59b` |
| `--color-shadow` | `oklch(0 0 0 / .1)` / `oklch(0 0 0 / .3)` | `#0000001A` / `#0000004D` (same value, now owned) |

Accent differs from the owned themes on purpose: they route `--color-accent`
to `--accent-signal`; default's signal is the olive chart hue, so its
buttons/focus rings stay monochrome, on `--ink-primary`. Left stock on
purpose: `--color-neutral`, `--color-overlay-pressed` (hueless alpha, already
scheme-correct) and the categorical `--color-*-{red..pink}` set (Badge
colour variants and `--viz-*`'s source, a separate open palette question).

## UI face: Inter, body weight 450 (2026-10-25)

Direct order, reference: Attio's product UI (Inter, 400–600, tight tracking).
Finding first: Astryx theme-neutral names Figtree for `--font-family-body` /
`--font-family-heading`, but no `@font-face` or link ever loaded it, so the UI
rendered in the OS system font (verified live: computed family began
`Figtree, -apple-system`, no Figtree face loaded). Now: Inter (variable,
`wght 400..700`) loaded by the same Google Fonts link as Merriweather
(`app/index.html`, `.storybook/preview-head.html`); in `tokens.base.css`
`--font-ui` is the Inter stack and Astryx's `--font-family-body/-heading` are
re-pointed at it (unlayered, so it outranks Astryx's `@layer astryx-theme`
value — confirmed live). `--font-weight-normal: 450` (Astryx stock 400; takes
effect on Astryx text — measured body 400 → 450), new primitive `--tracking-ui:
-0.01em` applied on `html, body`. All five themes (type face is not a
per-theme register). Not changed: `--font-family-code`, the data/mono face, the
Merriweather voice face. Open: the data face inherits the -0.01em tracking.

## Shell nav fill + hairlines: `--nav-surface`, `--shell-divider` (2026-10-25)

Two new semantic tokens, all five themes plus the user overlay. Reference:
ElevenLabs Agents. Default: `--nav-surface` takes the old page-tray colour
(`light-dark(oklch(.968 .006 85), var(--surface-1))`), `--pane-surface` drops
to `--surface-0` (page pane no longer reads as a tray), `--shell-divider:
var(--edge)` draws the nav's right hairline (Sidebar.module.css) and the top
bar's bottom hairline (WorkbenchTitleBar.module.css). ops-dark / glass /
glass-light / safe-one: `--nav-surface: var(--surface-0)`, `--shell-divider:
transparent`, so they're unchanged. User overlay: dark mirrors default; light
sets nav and pane to `--surface-0` (its ladder puts the page below the tray).
No Astryx variable involved; the nav is painted on our own `.nav` class.

## `--page-aligned` — page content aligns with the top bar (2026-10-26)

New flag token, all five themes: `1` in default, `0` in ops-dark / glass /
glass-light / safe-one. Direct order: page content was 40px right of the top
bar's text (row margin 24 + `.margin` 24 + `.paneBody` 16 vs the bar's 24).
When `1`, PageShell drops its own start margin and its pane padding
(`.margin`, `.paneBody`, the title row's inline padding, and `--pane-inset`,
which bleed.module.css cancels) so content takes the bar's inset; the end side
keeps `.margin`'s 24, which equals the bar's right inset. Only default has an
invisible pane (`--pane-surface` = page colour, no divider), so only default
can drop the inset; themes with a visible pane keep it. Mobile is unchanged
(its own media query already zeroes both).

## Type scale and tracking (2026-11-07, typography review, direct order)

Re-pointed in `tokens.base.css`, unlayered (outranks Astryx's `@layer astryx-theme`, same mechanism as `--font-family-body`):

| Astryx variable | Was | Now |
|---|---|---|
| `--text-large-size` / `-leading` | 17px / 24px | `--text-16` / `--leading-16` (24px) |
| `--text-supporting-leading` | 20px (1.67 at 12px) | `--leading-12` (16px) |
| `--text-heading-1-leading` | 32px | `--leading-24` (28px) |
| `--text-heading-2-leading` | 28px | `--leading-20` (24px) |
| `--text-heading-3-size` / `-leading` | 17px / 24px | `--text-16` / `--leading-16` |
| `--text-heading-6-size` / `-leading` | 10px / 16px | `--text-11` / `--leading-11` |
| `--text-display-2-size` / `-leading` | 35px / 44px | `--text-32` / `--leading-32` (36px) |

Rules in `theme.default.css` (unconditional section): `:where(*)` carries `--tracking-14`; `.astryx-text[data-type]` and `.astryx-heading[data-level]` select their exact `--tracking-*` step; `:where(svg text)` sets the UI face with tabular figures; `html` sets `font-weight: var(--font-weight-normal)` so non-Astryx text matches Astryx's 450; the tiny avatar's initial is raised from 8px to `--text-11`. Replaces the single `--tracking-ui: -0.01em` on `html`, which inherited as a fixed -0.16px at every size.


## theme.default.css — chart palette authored, accent recoloured (2026-11-12)

Direct order: chart colours read "like PowerPoint"; target a two-colour system (reference: Hebbia). Supersedes the `--viz-1`…`--viz-6` pass-through rows in the table near the top of this file and the 2026-10-14 limestone `--accent-signal`.

| Token | Was | Now (light / dark) |
|---|---|---|
| `--accent-signal` | `oklch(.58 .05 100)` / `oklch(.80 .045 100)` (limestone) | `oklch(.50 .17 272)` / `oklch(.74 .13 275)` (indigo) |
| `--viz-1` | `--color-icon-blue` | `var(--accent-signal)` |
| `--viz-2` | `--color-icon-teal` | `oklch(.64 .10 195)` / `oklch(.80 .10 195)` |
| `--viz-3` | `--color-icon-yellow` | `oklch(.34 .12 270)` / `oklch(.55 .15 272)` |
| `--viz-4` | `--color-icon-purple` | `oklch(.66 .13 278)` / `oklch(.88 .06 282)` |
| `--viz-5` | `--color-icon-red` | `oklch(.42 .07 205)` / `oklch(.60 .09 200)` |
| `--viz-6` | `--color-icon-green` | `oklch(.74 .085 192)` / `oklch(.92 .045 192)` |

Two hues (indigo 270–282, teal 192–205), three tones each. No Astryx variable is overridden: direction A only, as before — `--color-icon-*` keep their stock values for Astryx's own components, and the default theme simply stops reading them for charts. The four ◆ themes and `theme.user.css` keep their existing hue-wheel palettes; only their new motion/fill tokens were added for parity.

Measured against `--surface-1` (same OKLCH → sRGB luminance method as the rest of this file): accent 6.2:1 light / 7.1:1 dark; worst adjacent-slot ΔE (OKLab ×100) 22.8 light / 16.1 dark, 20.3 / 12.0 under simulated deuteranopia. Light-scheme `--viz-6` is 2.2:1 — below the 3:1 graphical floor, last in the order for that reason.

## Skeleton mask tokens (2026-11-18)

New semantic tokens `--skeleton-base`, `--skeleton-highlight`, `--skeleton-radius`
in all five themes (same change, parity-checked), consumed only by
`SkeletonMask.module.css`. Not bridged into Astryx (no cascade variable
overridden). Every theme maps them identically as aliases, so each theme's own
selected-fill tones carry the shimmer (translucent on glass, readable over
blur): `--skeleton-base: var(--surface-selected)`, `--skeleton-highlight:
var(--surface-selected-hover)`, `--skeleton-radius: var(--radius-4)`. A theme
that needs different tones overrides these three lines only.

## Voice face without serif (2026-12-05)

Direct order: "no serif anymore". `--font-voice` (tokens.base.css) now resolves
to `--font-ui` (Inter), so every `--face-voice` consumer (agent prose:
TextBlock, Recommendation, SceneSummary, DashboardSummaryHeader, Market Pulse
sentiment and cards, Home suggestions) reads in the UI face in all five themes.
The token pair stays as the prose's one hook. Merriweather is no longer
requested by `app/index.html` or `.storybook/preview-head.html`. Supersedes the
2026-07-16 Merriweather ruling and the "Merriweather voice face" note above.
