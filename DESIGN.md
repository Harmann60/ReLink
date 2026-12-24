---
version: alpha
name: ReLink
description: A map-led simulator for comparing road repairs and hospital access.
colors:
  primary: "#057366"
  on-primary: "#FFFFFF"
  surface: "#F4F7F8"
  on-surface: "#142838"
  muted: "#586A7B"
  horizon: "#06232B"
  highlight: "#B0F8CE"
  blocked: "#DB4939"
  open: "#526777"
  repaired: "#00876F"
  route: "#3156CE"
typography:
  headline:
    fontFamily: Inter Variable
    fontSize: 86px
    fontWeight: 660
    lineHeight: 0.99
    letterSpacing: -0.065em
  body:
    fontFamily: Inter Variable
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
spacing:
  compact: 8px
  control: 12px
  section: 24px
rounded:
  control: 9px
  panel: 12px
---

## Overview

Start with a decision about which road to repair. Let the mountain illustration introduce the setting. In the simulator, give the map and the repair queue priority.

## Colors

Reserve deep teal for the landscape and navigation. Use a single white headline and keep mint for the primary action. On the map, draw blocked roads as dashed red lines, open roads in slate, completed repairs in green and the selected hospital route in blue. Pair color with a line style, icon or text.

## Typography

Use Inter Variable with tabular numerals so values stay aligned as the clock advances. Scale the opening question with the viewport and keep community names legible at mobile widths.

## Layout

Place the queue beside the map on desktop and below it on narrow screens. Keep playback controls beside the timeline. Give the map the full viewport during presentation mode.

## Elevation & Depth

Use thin borders to separate controls. Reserve shadows for overlays that sit above the map.

## Shapes

Use modest corner radii on controls. Keep labels short and let the map markers carry location information.

## Motion

Respect reduced motion. Tie vehicle movement to repair progress. Never show an active repair as a usable route before its completion event.

## Voice & Content Strategy

Use plain language and units for every metric. Label simulated values and distinguish them from observed data. Never invent testimonials, logos, user counts or stats.

## Components

Keep the selected community, hospital route and simulation hour consistent across map, diagram and comparison views. Show a visible keyboard focus indicator for interactive roads.

## Do's and Don'ts

Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining. Keep the scenario assumptions, map attribution and access status visible where they matter.
