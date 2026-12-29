---
version: alpha
name: ReLink
description: A map-led simulator for comparing road repairs and hospital access.
colors:
  primary: "#B7430C"
  on-primary: "#FFFFFF"
  surface: "#FFFFFF"
  on-surface: "#102338"
  muted: "#586A7B"
  horizon: "#102338"
  highlight: "#FF884F"
  blocked: "#DB4939"
  open: "#526777"
  repaired: "#00876F"
  route: "#3156CE"
typography:
  headline:
    fontFamily: Mukta
    fontSize: 132px
    fontWeight: 700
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

Start with a decision about which road to repair. Open on a full-bleed photograph of Kalpa. Keep a text-only ReLink wordmark. Let readers move to Nako and Chitkul through a manual strip of photographs. Keep the sunlit peak clear above the title. Use real, credited photographs of Kinnaur Kailash, the cliff road and Pune’s riverfront. Keep the landslide and Pune flood scenes alongside the winter drill. In the simulator, give the map and the repair queue priority.

## Colors

Overlay white navigation and a white headline on the scene. Use orange for primary actions and the selected drill. Pair the bright shade with navy on dark photographs and use burnt orange with white in the simulator. On the map, draw blocked roads as dashed red lines, open roads in slate, completed repairs in green and the selected hospital route in blue. Pair color with a line style, icon or text.

## Typography

Use Inter Variable with tabular numerals so values stay aligned as the clock advances. Use Mukta Bold for headings, with the recovery decision as the largest type on the page. Scale the name with the viewport and keep community names legible at mobile widths.

## Layout

Group locations and drills at the foot of the landscape. Separate the two models with an explicit comparison. Use a compact workspace header, a collapsible editor, the map with its timeline and a decision inspector. Use the real corridor shapes for the map shortcut. The first road challenge pairs a dark schematic with a light decision panel. Show the recommendation only after a choice. Stack the panels on phones and keep the scoring explanation beside the result. Place the queue beside the map on desktop and below it on narrow screens. Keep playback controls beside the timeline. Give the map the full viewport during presentation mode. In Live drill, keep a shared time control under the geographic map. Use a white dispatch sheet next to the map on wide screens and stack it below on phones. In terrain view draw the elevation mesh with a dark backdrop. The printable plan uses a light map, direct labels and a chronological list of jobs.

## Elevation & Depth

Use thin borders to separate controls. Reserve shadows for overlays that sit above the map.

## Shapes

Use small corner radii on controls and simple rules between metrics. Keep labels short and let the map markers carry location information.

## Motion

Respect reduced motion. Give snowfall a pause control and stop it offscreen. Tie vehicle movement to repair progress. Never show an active repair as a usable route before its completion event.

## Voice & Content Strategy

Use plain language and units for every metric. Label simulated values and distinguish them from observed data. Never invent testimonials, logos, user counts or stats.

## Components

Keep the selected community, hospital route and simulation hour consistent across map, diagram and comparison views. Show a visible keyboard focus indicator for interactive roads.

## Do's and Don'ts

Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining. Keep the scenario assumptions, map attribution and access status visible where they matter.

## Illustrated guide

Use the same photographs, Mukta headings, Inter text and road colours as the simulator. Keep the Kinnaur summit clear above the wordmark. Open the Pune and field planning chapters with the river and road photographs. Use current simulator screenshots for worked examples. Keep the printed guide readable without colour, hover or an internet connection. Label estimates and link to the evidence for each model.
