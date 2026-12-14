---
name: finish-em
description: A dark-first blue-slate control room for personal task triage
colors:
  background: "#191e25"
  surface: "#202630"
  surface-raised: "#242c37"
  sidebar: "#1d232b"
  border: "#35404f"
  foreground: "#edf1f5"
  muted: "#aebac8"
  accent: "#a8bfd9"
  accent-foreground: "#17212d"
  accent-soft: "#293646"
  p1-urgent: "#ef97a1"
  p2-high: "#dfbe80"
  p3-normal: "#99c8ae"
  p4-low: "#a8bfd9"
typography:
  page:
    fontFamily: '"DM Sans Variable", ui-sans-serif, system-ui, sans-serif'
    fontSize: "28px"
    fontWeight: 600
    lineHeight: "1.2"
  field:
    fontFamily: '"DM Sans Variable", ui-sans-serif, system-ui, sans-serif'
    fontSize: "21px"
    fontWeight: 400
    lineHeight: "1.4"
  lead:
    fontFamily: '"DM Sans Variable", ui-sans-serif, system-ui, sans-serif'
    fontSize: "17px (19px desktop)"
    fontWeight: 500
    lineHeight: "1.375"
  heading:
    fontFamily: '"DM Sans Variable", ui-sans-serif, system-ui, sans-serif'
    fontSize: "15px"
    fontWeight: 500
    lineHeight: "1.4"
  body:
    fontFamily: '"DM Sans Variable", ui-sans-serif, system-ui, sans-serif'
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "1.5"
  label:
    fontFamily: '"DM Sans Variable", ui-sans-serif, system-ui, sans-serif'
    fontSize: "12px (13px desktop)"
    fontWeight: 400
    lineHeight: "1.5"
  micro:
    fontFamily: '"DM Sans Variable", ui-sans-serif, system-ui, sans-serif'
    fontSize: "10px"
    fontWeight: 500
    lineHeight: "normal"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  full: "9999px"
spacing:
  gutter: "16px"
  row-desktop: "6px"
  row-mobile: "10px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.background}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.accent}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    padding: "4px 12px"
  badge:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.background}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
---

# Design System: finish-em

## Overview

**Creative North Star: "The Control Room"**

finish-em is a dense, dark-first instrument panel for one operator, not a
storefront for many visitors. Every surface — the task list, the status bar's
overdue/today/week counters, the weekly goals ticker, the calendar sync — is
built to stay visible and legible at once, the way a console keeps its gauges
in view rather than hiding them behind menus. The palette is almost entirely
cool blue-slate; the only strong hues are the four-step priority scale,
which exists to be read at a glance across a long list, not to decorate it.
Density and speed lead; decoration follows only where it clarifies status.
This is explicitly not a soft, illustrated, Todoist-style task app — it takes
its cues from Linear: keyboard-first, dark-mode-native, information-dense
without becoming cluttered.

**Key Characteristics:**
- Dark-first, blue-slate neutral, near-monochrome by default
- One saturated signal system (priority p1–p4), reserved for meaning
- Flat surfaces distinguished by tone, not shadow
- Small radii, tight padding, 14px base type — built for scanning rows, not reading prose
- Touch and keyboard both first-class (swipe gestures on mobile, hotkeys on desktop), never at odds

## Colors

A cool blue-slate neutral ramp with one muted steel-blue accent and four soft priority hues. There is no decorative brand color. Tokens live in `src/web/styles.css`: dark values in `@theme`, light values in `html.light`. Values below are dark / light.

### Accent
- **Steel** (`#a8bfd9` / `#435c76`): `accent`. Focus rings, links, selected nav, primary button fill, the Now bar status. Text on an accent fill uses `accent-foreground` (`#17212d` / `#fbfcfe`).
- **Steel Soft** (`#293646` / `#e7edf3`): `accent-soft`. The Now bar card and other quiet accent fills.

### Priority signal
- **P1 Urgent** (`#ef97a1` / `#a34453`, rose): overdue dates and urgent flags. The only color that may interrupt a neutral row.
- **P2 High** (`#dfbe80` / `#8a642b`, amber): high-priority flag.
- **P3 Normal** (`#99c8ae` / `#3e755a`, sage): normal-priority flag and the completed check.
- **P4 Low** (`#a8bfd9` / `#435c76`): low-priority flag. It is the same value as the accent.

### Neutral
- **Background** (`#191e25` / `#f5f7fa`): the page canvas. The `theme-color` meta in `state/ui.tsx` uses these two values, so the iPhone status bar matches.
- **Sidebar** (`#1d232b` / `#eceff3`): the navigation column.
- **Surface** (`#202630` / `#edf0f4`): hovered rows, inputs, inactive controls.
- **Surface Raised** (`#242c37` / `#fbfcfe`): dialogs, popovers, the mobile nav, selected rows.
- **Border** (`#35404f` / `#dde2e9`): 1px hairlines only.
- **Foreground** (`#edf1f5` / `#293440`): primary text.
- **Muted** (`#aebac8` / `#5e666f`): secondary text, metadata, counts. Use it at full strength on small text, never `text-muted/70`.

### Named Rules
**The Signal Rule.** Priority colors are status, read at a glance across a list: urgency, priority, completion. Never use them for backgrounds, decorative borders or mood. A new color must carry a signal role of its own.

**Change both themes together.** Every token has a dark and a light value. A new token goes in `@theme` and in `html.light` in the same change.

## Typography

**Font:** DM Sans Variable (`@fontsource-variable/dm-sans`, opsz axis with `font-optical-sizing: auto`), falling back to the system sans stack. One family, weight-differentiated.

### Hierarchy
Each step is a Tailwind token in `src/web/styles.css` (`@theme --text-*`). Use the token, never a literal `text-[Npx]`.
- **Page** (`text-page`, 28px, 600, `tracking-tight`): the one `h1` per view, including Today.
- **Field** (`text-field`, 21px): the title inputs in the task and project dialogs.
- **Lead** (`text-lead`, 17px mobile, 19px desktop): the Now bar's focused task.
- **Heading** (`text-heading`, 15px, 500): dialog section headers and sidebar nav rows.
- **Body** (`text-sm`, 14px): task titles, rows, form fields.
- **Label** (`text-xs`, 12px mobile, 13px desktop): row metadata, counts, dates, and section labels (semibold, sentence case, never uppercase). This is the minimum size for content text.
- **Micro** (`text-micro`, 10px): mobile bottom-nav captions only, where space is fixed and each caption sits under an icon.

### Named Rules
**Twelve Pixel Floor.** Content text is never smaller than `text-xs`. Only `text-micro` nav captions go below it. Muted text uses `text-muted` at full strength, never `text-muted/70`, so small text keeps AA contrast.

**Register new sizes with cn().** `src/lib/utils.ts` tells tailwind-merge about each custom size. A new `--text-*` token must be added there too, or `cn()` reads it as a colour and drops it.

## Layout

Density over whitespace. A 16px gutter (`px-4`) sets the outer margin for
headers, search, and list containers; rows themselves sit on a matching 8px
(`px-2`) inner gutter so row content lines up with the page edge. Desktop
rows are compact (`py-1.5`, ~1.5rem tall); below the `md` breakpoint every
interactive row grows to a 44px minimum tap target (`min-h-[44px] py-2.5`)
without changing the underlying data density — same information, bigger hit
area. Nested tasks indent by 22px per depth level on desktop, 16px on mobile.
The app shell is a fixed-height flex column (`100dvh`, safe-area insets for
iOS notch/home-indicator) with a persistent sidebar (desktop) or slide-out
drawer (mobile) and a persistent bottom status bar showing overdue/today/week
counts and the weekly goal ticker — nothing scrolls those out of view.

## Elevation & Depth

Flat by default. Depth between the background/surface/surface-raised tiers is
conveyed through tone stepping, not shadow: unselected rows are transparent,
hover raises to `surface`, selected/active raises to `surface-raised` with a
1px accent ring. `shadow-sm` appears only on interactive controls at rest
(buttons, inputs) as a barely-there separation cue, and true overlays
(dialogs, popovers, command palette) get a real `shadow-2xl` to read clearly
as floating above the page. This is a working default, not a hard ceiling —
future work may add elevation more deliberately (e.g. a stronger hover lift)
where it earns its place, but shadow should stay purposeful rather than
becoming ambient decoration.

## Shapes

Small, consistent radii throughout: `4px` on the tightest controls, `6px`
(`rounded-md`) as the dominant radius for rows, buttons, inputs, and dialogs,
`8px` (`rounded-lg`) on dialog shells, and full pill radius only on badges
and the priority/status chips. Borders are always 1px and always `border`
(the hairline token) — never a colored or thick accent border. No card
outlines around ordinary content; borders mark real boundaries (inputs,
dialogs, separators), not decoration.

## Components

Utilitarian and quiet: every control should recede so task content leads.
Chrome exists to be legible, not to be admired.

### Buttons
- **Shape:** `rounded-md` (6px), `h-9` default / `h-8` small / `h-10` large.
- **Primary (`default`):** `accent` background, `background` text — the ring/focus color inverted into a solid fill; used sparingly (one primary action per view).
- **Outline / Ghost:** transparent background, `border` hairline (outline only) or none (ghost); both raise to `surface` on hover.
- **Hover / Focus:** color-mix opacity shifts on hover (`/90`, `/80`), a 1px `accent` focus ring with `-2px` offset on focus-visible — no scale or shadow transforms.

### Chips / Badges
- **Style:** full-radius pill, `accent`-on-`background` by default, `surface`-on-`foreground` for the secondary variant, `p1`-on-`background` for destructive/urgent state.
- **State:** static, not selectable — used for status labels (priority word, project tag), not filter toggles.

### Cards / Containers
- **Corner Style:** `rounded-md` (dialogs use `rounded-lg`).
- **Background:** `surface-raised` for dialogs and popovers; ordinary content containers stay `background` or `surface` with no card framing at all — see the Named Rule below.
- **Shadow Strategy:** none at rest; see Elevation & Depth.
- **Border:** 1px `border` hairline, or none where a background-tone shift already separates the region.

### Inputs / Fields
- **Style:** `surface` background, 1px `border` hairline, `rounded-md`, `shadow-sm` at rest.
- **Focus:** 1px `accent` ring, no border-color change, no glow.
- **Disabled:** 50% opacity, pointer-events none.

### Navigation
- **Style:** flat list items, `rounded-md`, `text-muted` at rest, `foreground` + `surface-raised` background when active, `surface` on hover. Row height is `py-1.5` on desktop and grows to an 11 (44px) minimum on the mobile drawer, matching the row density rule in Layout. Counts render right-aligned in `muted` 12px type.

### Signature Component: Status Bar
A persistent, single-line instrument strip (not a card, not a panel) pinned
to the bottom of the shell: overdue count (turns `p1` red when non-zero and
links to the Overdue view), today/week completion counts, a scrolling weekly
goals ticker, and a Nyan Cat progress indicator toward the daily goal on the
far right. It is the one place in the app where a bit of personality
(the Nyan Cat) is allowed, precisely because it sits outside the primary
task-triage surfaces.

## Do's and Don'ts

### Do:
- **Do** keep the priority palette (p1–p4) as the only saturated color family; every new status or signal should map onto it or extend it with the same signal-only role, not introduce a new hue.
- **Do** use tone-stepping (`background` → `surface` → `surface-raised`) for depth and state, not shadow.
- **Do** keep the body type at 14px and reach for weight/color before introducing a new type size.
- **Do** give every touch-only row a 44px minimum tap target without changing its desktop density.

### Don't:
- **Don't** wrap ordinary list content in a card. Rows sit directly on the page background; borders and tone shifts do the separating work cards would otherwise do.
- **Don't** add colored or thick borders (side-stripes, accent outlines) as a decorative device. Borders are always the 1px hairline token.
- **Don't** introduce gradients, glassmorphism, or ambient shadow — the system is flat and tonal by design.
- **Don't** let the Nyan Cat / easter-egg register bleed into primary task, project, or planning surfaces — personality stays in the status bar corner it already owns.
