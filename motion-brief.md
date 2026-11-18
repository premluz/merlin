# Merlin — Motion Brief

Status: proposal for ratification (2026-10-25); §6 backlog built the same day. Same standing as `tokens-spec.md` once Prem signs it off.

Merlin's motion is already mostly right: the trail, panes opening, the nav collapsing all feel calm. This brief doesn't reinvent that. It names the language we already speak, closes the gaps, and sets the rules for anything new — starting with the Entity Detail exit.

---

## 1. Character

**Apple-style restraint, but directed.** Motion is never decoration. Every animation answers one of four questions, or it doesn't ship:

1. **Where did this come from / go to?** (spatial continuity)
2. **What just changed?** (state change)
3. **Is it working?** (progress — the trail, streaming)
4. **What should I look at first?** (assembly order)

If an animation answers none of these, it's noise. "Gratuitous or excessive animation can distract people and may make them feel disconnected or physically uncomfortable" (Apple HIG, Motion).

---

## 2. Principles

1. **Purpose over polish.** Animate state changes and spatial moves; don't animate things that merely exist.
2. **Brief and precise.** Most UI motion under 300ms (Kowalski). Apple: "brief and precise… feels lightweight and unobtrusive." Merlin's only exceptions are *layout* changes (panes, nav) and *data* reveals (charts, trail), which earn up to 480ms because the eye is tracking a real move.
3. **Exits are faster than entrances.** Leaving is not an event; arriving is. Our ratio is roughly 1 : 1.7 (120ms out / 200ms in in the matte themes).
4. **Frequency inverts intensity.** The more often a thing happens, the less it moves. Hover, selection, typing: colour only, no travel. Apple: "generally avoid adding motion to UI interactions that occur frequently." Kowalski: no animation on keyboard-triggered actions.
5. **One thing moves at a time — or things move in a stated order.** Never let two layout changes fight for the same space. When a change has parts, sequence them (Home → page is the reference: out, then in).
6. **Layout settles before content arrives.** Panes take their final width before (or while) content fades in; content never re-wraps mid-animation. (Trail labels keep their full sentence in the DOM for exactly this reason.)
7. **Things leave toward where they're going and arrive from where they came.** The composer drifts right as it docks right; the artifact pane slides in from the right edge it lives on.
8. **Never make people wait.** Every animation is interruptible; clicks during motion land. Apple: "Let people cancel motion."
9. **Motion is optional.** No information is conveyed by motion alone. Every animation has a `prefers-reduced-motion` path (opacity-only or instant).
10. **Cheap properties.** `transform` and `opacity` by default (compositor-only, 60fps). Animating `width`/`flex` is allowed **only** for the two layout events where the row genuinely has to reflow — pane open/close and nav collapse — and is listed as a known exception.

---

## 3. Token system (what exists, what to add)

Motion lives in tokens only (CLAUDE.md rule 15). Primitives in `tokens.base.css`, semantic pacing per theme.

### Durations (primitives — keep)

| Token | Value | Use |
|---|---|---|
| `--duration-120` | 120ms | exits, dismissals |
| `--duration-200` | 200ms | enters, small state changes |
| `--duration-320` | 320ms | enters in the glass themes (unhurried register) |
| `--duration-480` | 480ms | layout reflow, chart/data reveal |
| `--duration-1600` | 1600ms | ambient loops only (thinking shimmer) |

### Easing (primitives — keep, add one)

| Token | Curve | Use |
|---|---|---|
| `--ease-standard` | `cubic-bezier(.2, 0, 0, 1)` | most enters and state changes |
| `--ease-decel` | `cubic-bezier(0, 0, .2, 1)` | things arriving from off-screen |
| `--ease-float` | `cubic-bezier(.16, 1, .3, 1)` | layout reflow — long, soft settle |
| **`--ease-accel`** *(new)* | `cubic-bezier(.4, 0, 1, 1)` | **exits.** Today exits reuse `--ease-standard`, which decelerates — wrong for leaving. Things that leave should accelerate away. |

### Spring feel without a library (proposal)

CSS `linear()` can trace a spring's settle as a timing function — no Framer Motion, no GSAP (both off the dependency list). Use a **critically damped** curve (no overshoot) for the two layout events, replacing `--ease-float` on pane and nav reflow: same duration, a slightly more physical settle. Overshoot stays out — it reads playful, not analytical (see the awwwards-motion comparison, 2026-10-25). Add as `--ease-settle`, generated once from a damped-spring formula and committed with the formula in a comment, so it can be regenerated rather than hand-tuned.

### Semantic pacing (per theme — keep)

`--motion-enter-*`, `--motion-exit-*`, `--motion-reflow-*`, `--motion-assembly-stagger`, `--motion-assembly-duration` / `-ease` (2026-11-12: a generated node materialising — 480ms, critically damped), `--motion-table-stagger`, `--motion-chart-reveal-duration` / `-ease` (2026-11-12: a 480ms settle on `--ease-float` — only the last `--motion-chart-settle` of a chart moves), `--motion-shimmer-duration`. Glass themes run slower (320/200ms, 90ms stagger) by design — "unhurried" is part of that register.

### Distance (new — currently hardcoded three ways)

| Token *(new)* | Value | Use |
|---|---|---|
| `--motion-rise` | `var(--space-4)` | content settling in (assembly reveal, list items, table rows) |
| `--motion-drift` | `var(--space-48)` | a whole surface travelling (composer docking, artifact pane) |
| `--motion-recede` | `.98` (scale) | a whole page leaving (see §5) |

Today the "rise" is `4px` in `assembly.module.css`, `8px` in `AnimatedListItem` and `EntityAssetTable`, and `--space-8` in the Home sequence. One value, one token.

### Stagger caps (new rule)

A stagger exists to show order, not to make people wait. **Cap any stagger at 6 steps** — items beyond the 6th appear with the 6th. A 40-row table should not take 40 × 30ms to arrive.

---

## 4. Choreography catalogue (current, with verdicts)

| Pattern | Where | Verdict |
|---|---|---|
| **Scene assembly** — staggered rise in `reveal` order | `renderer/assembly.module.css` | Keep. Move `4px` → `--motion-rise`. |
| **Scene exit** — opacity out | `renderer/sceneExit.css` | Keep. Switch to `--ease-accel`. |
| **Thinking trail** — shimmer on the active step, feathered stream on settle | `trail/` | Keep — this is the signature. Add reduced-motion to the shimmer pulse if missing. |
| **Artifact pane** — page shrinks live while the pane slides left + fades in, 480ms float | `ArtifactStackMount` | Keep. The benchmark for "layout + content together." |
| **Chat pane** — fixed-width fade/drift in on Home→page; width reflow otherwise | `TranscriptPaneMount` | Keep. |
| **Home → page** — out (fade + drift right), then in (page fades up at final width beside docked chat) | `useHomeToPageSequence` | Keep. The benchmark for sequencing. |
| **Nav collapse** — width 260↔64 on reflow tokens, icons stationary | `Sidebar.module.css` | Keep (new). |
| **List / table stagger** — items rise in | `AnimatedListItem`, `EntityAssetTable` | Keep. Unify distance; apply stagger cap. |
| **Chart reveal** — line draw + area fade | `chartReveal.ts`, `AssetTrendGlyph` | Keep. |
| **Hover / selected** — colour only, no travel | theme files | Keep. Correct per principle 4. |
| **Legacy left-edge slides** — `merlin-panel-slide-in-left` / `-out-left` | `ArtifactStackMount.css` | **Remove.** Deprecated and unreferenced (the plain `slide-in/out` stay — `PaneFitCollapseHarness` still uses them). |

---

## 5. New: Entity Detail exit

**Problem.** Leaving Entity Detail (Back, a nav click, another entity) currently just swaps. The page can be scrolled anywhere — the header may be off-screen — so a header-led animation would play to nobody.

**Spec: the whole page recedes.**

- **What moves:** the page pane as one surface (not its children).
- **How:** `scale 1 → var(--motion-recede)` + `opacity 1 → 0` + `translateY 0 → var(--motion-rise)` — it shrinks slightly, fades, and settles down, reading as "going back to where it came from."
- **Origin:** the centre of the *visible* part of the pane (computed from its scroll position), not the page's top. Wherever you were looking is what recedes.
- **Timing:** `--motion-exit-duration` (120ms matte / 200ms glass) on `--ease-accel`. Fast — leaving is not an event.
- **Then:** the destination enters on its normal enter pattern (Discover's cards rise in). No overlap: out completes, then in (same sequencing rule as Home → page).
- **Optional stagger-out (reverse order), only if it earns its place:** sections *currently in the viewport* exit bottom-to-top, 20ms apart, max 4 steps, inside the same 200ms budget. Off-screen sections don't animate. Default: off — the single-surface recede is the restrained version; try stagger-out only if the plain recede feels too flat in review.
- **Reduced motion:** opacity only, 120ms.
- **Interruptible:** a click during the exit jumps straight to the destination.

Not doing: a shared-element "card morphs back into the Discover card." It's the most literal "return to position," but it's expensive, fragile across scroll and filters, and louder than this register.

---

## 6. Gaps to close (backlog, in priority order)

> **Status 2026-10-25: all six built** — reduced motion via distance-token zeroing in `tokens.base.css`; `--ease-accel` on every exit (`--motion-exit-ease` in all five themes); `--motion-rise/-drift/-recede` replacing the hardcoded distances; 6-step stagger cap in `AnimatedListItem` and the asset table; the two left-edge keyframes deleted; Entity Detail exit as the `receding` phase of `useHomeToPageSequence`. Also built: `--ease-settle` (the `linear()` spring) as the reflow ease. Kept as written below for the record.

1. **Reduced motion coverage.** Only 4 of ~23 animated files have a `prefers-reduced-motion` path (`AssetTrendGlyph`, `Sidebar`, `LabelReveal`, `ThinkingTrail`). Principle 9 needs all of them. Cheapest fix: one global rule in `tokens.base.css` that sets every `--duration-*` used for travel to near-zero and drops `--motion-rise/-drift` to 0 under reduced motion — opacity still fades, nothing moves.
2. **`--ease-accel` for every exit** (scene exit, pane out, Home→page out, detail exit).
3. **Distance tokens** — replace the three hardcoded rises and the 48px drifts.
4. **Stagger cap** in `AnimatedListItem` and the table.
5. **Remove the two deprecated left-edge slide keyframes.**
6. **Entity Detail exit** (§5).

---

## 7. Review checklist (for every new animation)

- Which of the four questions (§1) does it answer?
- How often will someone see it? Daily-repeat → colour only.
- Is the exit faster than the enter?
- Does anything else resize at the same time? If yes, sequence it.
- Transform/opacity only? If not, is it one of the two listed layout exceptions?
- Reduced-motion path?
- Can it be interrupted?
- Timing from tokens, not milliseconds in a file?
- Measured in-page (rAF recorder), not judged from screenshots.
- Look at it again the next day (Kowalski).

---

## Sources

- Apple Human Interface Guidelines — Motion (developer.apple.com/design/human-interface-guidelines/motion): purposeful motion, brevity and precision, avoid motion on frequent interactions, let people cancel motion, make motion optional.
- Emil Kowalski — "Great animations" (emilkowal.ski/ui/great-animations), author of animations.dev: under 300ms, ease-out for responsiveness, no animation on keyboard-triggered actions, frequency check, transform/opacity only, interruptibility, reduced motion, next-day review.
- animations.dev and Zero To Mastery's *Learn Motion Design* landing pages were checked; both are course outlines with no public guidance beyond topic names (easing, offset + delay, masking, parenting…), so nothing here is quoted from them.
