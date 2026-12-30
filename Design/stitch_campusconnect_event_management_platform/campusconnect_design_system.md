---
name: "CampusConnect Design System"
description: "A clean, university-inspired SaaS dashboard design system with royal academic blue, crisp white surfaces, and subtle neutral grays."
---

## Overview

CampusConnect is a centralized campus event management platform built for students, event organizers, and university administrators. The visual language balances academic authority with modern SaaS clarity: high-contrast royal blue anchors primary actions and active navigation states, while crisp white cards float over a cool light-gray canvas (`#FAF8FF` / `#F3F2FE`) for effortless scanning across dense schedules, participant tables, and analytics.

## Colors

The palette derives from a university royal blue (`#1D4ED8` / `#0037B0`) to establish trust and institutional clarity, paired with cool slate-tinted neutrals and semantic status hues for event states (`Upcoming`, `Ongoing`, `Completed`, `Confirmed`, `Waitlisted`).

- **Primary:** Anchors primary buttons, active sidebar items, and key metrics.
- **Secondary:** Supports subtle badges, secondary actions, and metadata containers.
- **Tertiary:** Highlights warm campus accents and featured callouts sparingly.
- **Status Colors:** Semantic green (`success`), amber (`warning`), and crimson (`error`) communicate event and registration states paired with text labels.

```yaml
colors:
  success: "#15803D"
  on-success: "#FFFFFF"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  light:
    primary: "#0037B0"
    on-primary: "#FFFFFF"
    primary-container: "#1D4ED8"
    on-primary-container: "#FFFFFF"
    secondary: "#4D5B94"
    on-secondary: "#FFFFFF"
    secondary-container: "#E0E7FF"
    on-secondary-container: "#1E293B"
    tertiary: "#7F2500"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFDBCF"
    on-tertiary-container: "#5C1900"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F4F6FA"
    on-background: "#1A1B23"
    surface: "#FFFFFF"
    surface-dim: "#E8ECF4"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F8FAFC"
    surface-container: "#F1F5F9"
    surface-container-high: "#E2E8F0"
    surface-container-highest: "#CBD5E1"
    on-surface: "#1A1B23"
    surface-variant: "#E0E1F4"
    on-surface-variant: "#434655"
    outline: "#64748B"
    outline-variant: "#CBD5E1"
    inverse-surface: "#2E3039"
    inverse-on-surface: "#F0F0FB"
    inverse-primary: "#B7C4FF"
    shadow: "#0F172A"
    scrim: "#0F172A"
  dark:
    primary: "#B7C4FF"
    on-primary: "#002682"
    primary-container: "#1D4ED8"
    on-primary-container: "#CAD3FF"
    secondary: "#B7C4FF"
    on-secondary: "#1D2C63"
    secondary-container: "#35437B"
    on-secondary-container: "#A4B2F1"
    tertiary: "#FFB59C"
    on-tertiary: "#5C1900"
    tertiary-container: "#A73400"
    on-tertiary-container: "#FFC9B7"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#11131B"
    on-background: "#E2E1ED"
    surface: "#1A1B23"
    surface-dim: "#11131B"
    surface-bright: "#373942"
    surface-container-lowest: "#0C0E16"
    surface-container-low: "#1A1B23"
    surface-container: "#1E1F27"
    surface-container-high: "#282932"
    surface-container-highest: "#33343D"
    on-surface: "#E2E1ED"
    surface-variant: "#434655"
    on-surface-variant: "#C4C5D7"
    outline: "#8E90A0"
    outline-variant: "#434655"
    inverse-surface: "#E2E1ED"
    inverse-on-surface: "#2E3039"
    inverse-primary: "#2151DA"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

CampusConnect pairs **Alata** for crisp, geometric display and section headings with **Instrument Sans** for highly legible body copy, table cells, and form controls, and **Red Hat Mono** for student IDs, registration counts, and tabular metrics.

```yaml
typography:
  display-lg:
    fontFamily: "Alata"
    fontSize: 36px
    fontWeight: 400
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Alata"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Alata"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Alata"
    fontSize: 20px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

The application uses a persistent left sidebar (`256px` on desktop, collapsible drawer on tablet and mobile) paired with a fluid main dashboard workspace (`max-w-[1440px]`). A strict `4px` / `8px` spacing scale governs internal component padding and grid gutters.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on tonal surface separation (`background: #F4F6FA` beneath `surface: #FFFFFF` cards) reinforced by subtle `1px` `outline-variant` borders and soft ambient shadows (`0 1px 3px rgba(15, 23, 42, 0.06)`). Modals and dropdowns elevate with deeper diffused shadows (`0 12px 32px rgba(15, 23, 42, 0.12)`).

## Shapes

Cards, modals, and form containers use clean `12px` (`md`) or `16px` (`lg`) rounded corners, while interactive buttons and inputs use `8px` (`DEFAULT`) and status badges use `full` pill radii.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and understated: button hover and role/tab switches respond in `150ms` (`ease-out`), while modals and drawers enter in `220ms` with a decelerating curve. Only `transform`, `opacity`, and color properties animate.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is clear, academic, and action-oriented. Sentence case is used for headings and descriptions, while navigation items and primary buttons use concise Title Case verb phrases (`Register for Event`, `Create Event`, `View Participants`, `Export CSV`). Empty states explain why a list is empty and offer a direct next action. Numbers and dates use consistent formats (`Oct 18, 2026 • 2:00 PM`) with `tabular-nums` for alignment.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
