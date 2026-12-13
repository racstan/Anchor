---
# Source: racstan/design-md designs/product/anchor/DESIGN.md at commit 00418e7 (2026-12-13). Edit it there, then copy it here.
# Anchor: a calm, local-first harbour for ideas, principles and decisions. NertiaKit's structure
# (spacing, radii, 44px targets, collapsible remembered sidebar, light/dark groups) with Notion's warm
# paper neutrals and Kalpadruma's ink, and Anchor's own harbour indigo. Dusk is a third, optional
# palette (Anchor Plus). Written for Anchor on 2026-12-12; replaces the undocumented "harbor" look.
version: alpha
name: Anchor
description: "A steady place for the thoughts you want to keep: warm paper and deep ink by day, a quiet harbour night by dark, one indigo for what you can act on."
colors:
  light:
    background: "#F6F4EF"      # --canvas: the app's backdrop
    surface: "#FFFFFF"         # cards, panels, dialogs
    surface-2: "#F9F7F3"       # inset rows, inputs at rest
    surface-3: "#EFECE5"       # pressed, selected rows, chips
    sidebar: "#F0EDE6"         # the sidebar follows the theme (no dark rail on a light page)
    sidebar-active: "#E4E0F6"
    border: "#E3DED4"          # --line: hairlines, decorative only
    border-strong: "#CEC7BA"   # --line-strong: dividers, card edges on hover
    border-control: "#8F887A"  # input and toggle outlines (3:1 on surface)
    text: "#1A1D26"            # --ink
    text-2: "#2B2F3A"          # --ink-2: secondary headings
    text-muted: "#565B67"      # --muted: descriptions, meta
    text-subtle: "#5F646E"     # --muted-2: timestamps, counts; 4.5:1 on every surface, primary-soft included
    primary: "#3B47C4"         # harbour indigo: actions, focus, the current place
    primary-hover: "#323DAE"
    on-primary: "#FFFFFF"
    primary-soft: "#ECEDFB"    # selected backgrounds, primary chips
    ring: "#3B47C4"
    ai: "#6D3BC9"
    success: "#2F7244"
    warning: "#92560A"         # 4.5:1 on primary-soft too
    danger: "#B3362B"
    accent-sage: "#0F7069"     # the five accent colours users pick for anchors and projects
    accent-sky: "#0A6496"
    accent-gold: "#8F5F00"
    accent-plum: "#7240C8"
  dark:
    background: "#0D1016"
    surface: "#141821"
    surface-2: "#1A1F2A"
    surface-3: "#222835"
    sidebar: "#0A0D12"
    sidebar-active: "#1F2540"
    border: "#2A303D"
    border-strong: "#3A4252"
    border-control: "#66707F"
    text: "#ECEEF3"
    text-2: "#D5D9E1"
    text-muted: "#A6ADBA"
    text-subtle: "#9BA2AE"     # 4.5:1 on primary-soft
    primary: "#9AA6FF"
    primary-hover: "#B0B9FF"
    on-primary: "#0D1016"      # dark text on the light indigo (8.4:1)
    primary-soft: "#232A4D"
    ring: "#9AA6FF"
    ai: "#C0A8FA"
    success: "#6FCB8F"
    warning: "#EDB054"
    danger: "#F08A7E"
    accent-sage: "#4FD1C5"
    accent-sky: "#6CC4F0"
    accent-gold: "#E8B64C"
    accent-plum: "#C3A6FA"
  dusk:
    note: "Optional third palette, a violet waterline for evenings (Anchor Plus). Light and Dark are always free."
    background: "#15131C"
    surface: "#201C2A"
    surface-2: "#272235"
    surface-3: "#302940"
    sidebar: "#100C16"
    sidebar-active: "#33264A"
    border: "#40354F"
    border-strong: "#54476A"
    border-control: "#7A6A8E"
    text: "#FBF7FF"
    text-2: "#E8DEEF"
    text-muted: "#BCADC9"
    text-subtle: "#B4A6C2"     # 4.5:1 on primary-soft
    primary: "#BBA6FF"
    primary-hover: "#CBBAFF"
    on-primary: "#15131C"      # was white on violet (2.7:1); dark text now (8.8:1)
    primary-soft: "#3A2D58"
    ring: "#BBA6FF"
    ai: "#D2C4FF"
    success: "#79D19A"
    warning: "#F0BA62"
    danger: "#F49A8F"
    accent-sage: "#5ED6C9"
    accent-sky: "#7CCBF2"
    accent-gold: "#EEC160"
    accent-plum: "#D2B8FF"
typography:
  font-sans: "Figtree, system-ui, -apple-system, 'Segoe UI', sans-serif"
  font-mono: "'JetBrains Mono', ui-monospace, Consolas, monospace"
  sizes: { xs: 12px, sm: 13px, md: 14px, base: 16px, lg: 18px, xl: 22px, 2xl: 28px, 3xl: 34px }
  line-height: { tight: 1.25, body: 1.55 }
  weights: { regular: 400, medium: 500, semibold: 600, bold: 700 }
spacing: { 1: 4px, 2: 8px, 3: 12px, 4: 16px, 5: 24px, 6: 32px, 7: 48px, 8: 64px }
rounded: { sm: 8px, md: 12px, lg: 14px, xl: 16px, 2xl: 20px, full: 9999px }
layout:
  mobile-breakpoint: 700px
  topbar-height: 68px
  sidebar: { expanded: 268px, icon-rail: 74px }
  detail-panel: 380px
  content-max: 1240px
  touch-target: 44px
motion:
  duration: { fast: 150ms, base: 200ms, settle: 320ms }
  easing: "cubic-bezier(0.2, 0.7, 0.2, 1)"
---

# Anchor

## Overview

Anchor is where someone keeps the ideas, principles and decisions they want to stay steady on. It
should feel like a good notebook on a quiet desk by a harbour: warm paper, deep ink, and one
indigo that always means "you can act here". It is a calm tool, used daily and for a long time, so
nothing shouts; the small delights (a card rising in, the harbour glow on Today, a Snapshot card
flying off the deck) are kept, and kept short.

Three modes share this look:

- **Full mode**: the workspace (Today, Anchors, Projects, Notes, Journal, Decisions, Walkthrough,
  Settings) with a sidebar, a top bar and, on phones, a bottom tab bar.
- **Vibe mode**: a minimal mode of Lists and Items, with a Lists rail and one list at a time.
- **Snapshot mode**: quick voice Snapshots and a swipe-card deck to review them.

## Colors

- Every colour is a token in one layer on `<html data-theme>`; components never use raw hex.
  Theme-specific rules are the exception, not the habit: a component that looks right in Light
  must look right in Dark and Dusk through tokens alone.
- Themes: **System** (the default, follows the operating system live), **Light**, **Dark**, and
  **Dusk** (an optional violet palette in Anchor Plus). Light and Dark are never behind a plan.
- The sidebar follows the theme: paper in Light, near-black in Dark and Dusk. Its text uses the
  normal `text` and `text-muted` tokens.
- `primary` is for actions, focus, the current page and selection. `primary-soft` backs selected
  rows and primary chips. Text on a `primary` fill uses `on-primary`, which is white in Light and
  dark ink in Dark and Dusk.
- `ai` marks anything the AI wrote or suggested. `success`, `warning`, `danger` carry meaning only.
- The five anchor accents (Indigo = `primary`, Mint = `accent-sage`, Azure = `accent-sky`, Gold =
  `accent-gold`, Violet = `accent-plum`) colour a card's edge, dot and chip; each also has a soft
  tint for fills. They are labels, never status.
- `text-subtle` is the lightest text allowed. Anything lighter is decoration (a hairline, a
  placeholder icon), never words.
- All text passes WCAG AA (4.5:1) on every surface it sits on; borders of controls and meaningful
  icons pass 3:1. State is never colour alone: pair it with an icon, a word or weight.

## Typography

- **Figtree** for everything in the interface; **JetBrains Mono** for serials (`P-0001`,
  `GLOBAL-ANCHOR-0001`), times and code.
- Sizes come from the scale only. Nothing is smaller than 12px: eyebrows and small labels are
  `xs` (12px) semibold with 0.04em tracking, meta is `sm` (13px), body `md`/`base`.
- Page titles `2xl`–`3xl` semibold with -0.02em tracking; card titles `base` semibold.
- Hierarchy comes from size and weight first, colour last.

## Layout

- **Sidebar** (268px, collapses to a 74px icon rail): brand at the top, the main views with
  counts, then projects, then the mode switch and settings at the bottom. Ctrl/⌘+B toggles it and
  the choice is remembered.
- **Top bar** (68px): breadcrumbs and page title on the left; search, notifications, the AI
  toggle and the **theme menu** on the right. Vibe and Snapshot keep their own slim top bars with
  the same theme menu.
- **Content** max 1240px; reading views (a note, a decision) narrower.
- **Side panels** (Notes list, Decision history, Walkthrough steps, Vibe's Lists rail) are all
  collapsible, and each remembers its state.
- **Phones (below 700px)**: the sidebar becomes a drawer (button, or a rightward swipe anywhere);
  a bottom tab bar holds the main views; safe-area insets on every edge; 16px side gutters; no
  sideways scrolling.

## Elevation & Depth

Paper on paper. Cards are `surface` with a 1px `border` and the softest shadow; hover lifts by a
shadow step, never by colour. Dialogs and popovers sit on `surface` with one soft large shadow
over a dimmed backdrop. Dark and Dusk use darker, stronger shadows and rely on the surface steps
(`surface` → `surface-2` → `surface-3`) for depth.

## Shapes

- Cards `lg` (14px), dialogs `2xl` (20px), inputs and buttons `md` (12px), chips and the theme
  menu's segmented control `full`.
- Anchor cards carry their accent as a 3px left edge.

## Components

- **Buttons**: primary (filled `primary`, `on-primary` text), secondary (`surface` with
  `border-strong`), quiet (text only, `surface-3` on hover), danger (filled `danger`). All at
  least 44px tall on touch, 36px with a 44px hit area on desktop pointers.
- **Icon buttons**: 44×44 hit area, 18px lucide icon, accessible name and title.
- **Theme menu**: an icon button showing the current choice (monitor = System, sun = Light,
  moon = Dark, moon with stars = Dusk) that opens a small menu with a check on the current one. Dusk shows a
  Plus badge when it is locked. Settings → Appearance shows the same choices as a segmented control.
- **Inputs**: `surface` fill, `border-control` outline, `primary` ring on focus.
- **Chips and tags**: `surface-3` or the accent's soft tint, `xs`/`sm` semibold text in the
  accent's text colour.
- **Focus**: every focusable element shows a 2px `ring` outline with 2px offset on
  `:focus-visible`. Never remove an outline without putting this ring in its place.
- **Confirm dialog**: one shared dialog for every "are you sure" (never the browser's
  `confirm`): the page behind is inert, focus starts on Cancel, Escape cancels, and the confirm
  button is filled `danger` for deletes and resets. A delete that is cheap to take back skips the
  dialog and offers **Undo** in the toast instead.
- **Counts in the sidebar**: `text-subtle` on a faint pill; on the active row the count is
  `primary` pulled 22% toward `text`, so it stays at 4.5:1 in every theme.
- **AI cards** fold to a one-line "Connect AI" row while no AI provider is connected; the person
  can open them, and the choice is remembered.
- **Toasts**: bottom centre, `surface` with a soft shadow, past tense ("Saved.").
- **Empty states**: an icon, a title, one line, one action.
- **Motion in CSS** names its properties (`transform`, `opacity`, and the colours of a hover
  tint), never `transition: all`.

## Motion

- Short (150–200ms), ease-out, transform and opacity only; colours switch in one frame when the
  theme changes (no shimmer).
- Kept on purpose, restyled only: page fade-in, cards rising in (`cardRise`), the Today harbour
  glow and orbits, the update dialog's orbit, attachment arrival, toasts and the command palette.
- **Snapshot deck**: the review card follows the finger; past 110px it flies off (right keeps,
  left skips) with Keep/Skip hints fading in as it moves, and shakes when a required answer is
  missing. Buttons and arrow keys do the same.
- **Vibe**: Items and Lists reorder by dragging a handle (pointer events) or by keyboard.
- **Drawer swipe**: on phones a rightward flick opens the sidebar and a leftward one closes it;
  vertical scrolling always wins.
- Under `prefers-reduced-motion` everything appears without movement.

## Do's and Don'ts

- Do keep one indigo for action; let paper and ink do the rest.
- Do keep every gesture above working when restyling: they are deliberate.
- Don't put text under 12px, or text in a colour lighter than `text-subtle`.
- Don't gate Light, Dark or System behind a plan.
- Don't add theme-specific overrides where a token would do.

## Responsive Behavior

- One mobile breakpoint at 700px (drawer, bottom tabs); 1200px widens the content and side panels.
- Touch targets at least 44px; hover-only actions also show on focus and on touch.
- The theme follows the OS live when set to System, including the `theme-color` of the browser
  and phone status bar.
