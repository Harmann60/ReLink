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
  horizon: "#101812"
  highlight: "#FFAE41"
  blocked: "#DB4939"
  open: "#526777"
  repaired: "#00876F"
  route: "#3156CE"
typography:
  headline:
    fontFamily: Inter Variable
    fontSize: 104px
    fontWeight: 610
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

Start with a decision about which road to repair. Open on a full-bleed winter view of Kinnaur. Frame the orange snowplough on the right, with the title over the valley to the left. Keep the landslide and Pune flood scenes alongside the winter drill. In the simulator, give the map and the repair queue priority.

## Colors

Overlay white navigation and a white headline on the scene. Repeat the truck’s safety orange in the launch action and selected drill. Keep teal in the simulator. On the map, draw blocked roads as dashed red lines, open roads in slate, completed repairs in green and the selected hospital route in blue. Pair color with a line style, icon or text.

## Typography

Use Inter Variable with tabular numerals so values stay aligned as the clock advances. Set Kinnaur in italic serif in the winter title and the final word in italic serif in the other scenes. Scale the opening question with the viewport and keep community names legible at mobile widths.

## Layout

Keep the scenario switcher along the bottom of the landscape. The first road challenge pairs a dark schematic with a light decision panel. Show the recommendation only after a choice. Stack the panels on phones and keep the scoring explanation beside the result. Place the queue beside the map on desktop and below it on narrow screens. Keep playback controls beside the timeline. Give the map the full viewport during presentation mode. In Live drill, keep a shared time control under the geographic map. Use a white dispatch sheet next to the map on wide screens and stack it below on phones. In terrain view draw the elevation mesh with a dark backdrop. The printable plan uses a light map, direct labels and a chronological list of jobs.

## Elevation & Depth

Use thin borders to separate controls. Reserve shadows for overlays that sit above the map.

## Shapes

Use modest corner radii on controls. Keep labels short and let the map markers carry location information.

## Motion

Respect reduced motion. Give snowfall a pause control and stop it offscreen. Tie vehicle movement to repair progress. Never show an active repair as a usable route before its completion event.

## Voice & Content Strategy

Use plain language and units for every metric. Label simulated values and distinguish them from observed data. Never invent testimonials, logos, user counts or stats.

## Components

Keep the selected community, hospital route and simulation hour consistent across map, diagram and comparison views. Show a visible keyboard focus indicator for interactive roads.

## Do's and Don'ts

Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining. Keep the scenario assumptions, map attribution and access status visible where they matter.
