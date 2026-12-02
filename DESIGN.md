---
name: Departures Hall
description: A career told as a split-flap departure board; every system built is a departure, every case study a platform.
colors:
  amber: "#f3a521"
  board: "#0f0f0e"
  flap: "#1f1f1d"
  flap-edge: "#2a2a27"
  ink: "#f1ece0"
  dim: "#a39e92"
  line-teal: "#37bab6"
  line-red: "#e45d53"
  line-blue: "#5b9ddf"
  line-green: "#67bb75"
  line-violet: "#a281d9"
  app: "#f4f2ec"
  app-panel: "#e7e3d8"
  app-line: "#cfcabd"
  app-ink: "#1c1b19"
  app-dim: "#5a574f"
  app-done: "#2c6748"
  app-alert: "#9b3920"
  corgi-ink: "#1c130c"
  corgi-coat: "#e08a3c"
  corgi-cream: "#f6ead6"
  corgi-cream-shade: "#dccab0"
  corgi-inner-ear: "#f0c4a0"
  corgi-cap: "#b23d2a"
  corgi-tongue: "#e2736c"
typography:
  display:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "130cqi"
    fontWeight: 600
    lineHeight: 1
  display-small:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "100cqi"
    fontWeight: 600
    lineHeight: 1
  headline:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    letterSpacing: "0.08em"
  title:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "0.04em"
  button:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    letterSpacing: "0.08em"
  label:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    letterSpacing: "0.1em"
  body:
    fontFamily: "Public Sans Variable, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.56
  body-small:
    fontFamily: "Public Sans Variable, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
rounded:
  sm: "0.25rem"
  md: "0.375rem"
  full: "9999px"
spacing:
  gutter-phone: "1rem"
  gutter-tablet: "2.5rem"
  gutter-desktop: "4rem"
  station-bar: "3.5rem"
  station-bar-phone: "5.5rem"
  section-menu: "12rem"
  section-menu-tablet: "10.5rem"
  section: "5rem"
  section-phone: "4rem"
  corgi-room: "4rem"
components:
  button-primary:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.board}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "1rem 1.75rem"
  button-primary-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.board}"
  button-outline:
    backgroundColor: "{colors.board}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "1rem 1.75rem"
  button-outline-hover:
    backgroundColor: "{colors.flap}"
    textColor: "{colors.ink}"
  flap-tile:
    backgroundColor: "{colors.flap}"
    textColor: "{colors.ink}"
    typography: "{typography.display}"
    rounded: "{rounded.sm}"
    width: "74px"
  sign-plate:
    backgroundColor: "{colors.flap}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0.25rem"
  stack-tag:
    backgroundColor: "{colors.flap}"
    textColor: "{colors.ink}"
    typography: "{typography.body-small}"
    rounded: "{rounded.sm}"
    padding: "0.25rem 0.625rem"
  board-row-hover:
    backgroundColor: "{colors.flap}"
  app-window:
    backgroundColor: "{colors.app}"
    textColor: "{colors.app-ink}"
    rounded: "{rounded.sm}"
---

# Design System: Departures Hall

## Overview

**Creative North Star: "The Departures Hall"**

The site is a station's departure board at night. A near-black board ground carries charcoal split-flap tiles with a visible hinge line, warm white flap ink, and condensed station-signage capitals. Each case study is a departure with its own metro line colour; opening one steps onto its platform, where a 3D architecture scene runs trains along tracks as the page scrolls. Body copy is a plain, readable sans that steps back so the board does the talking.

Density is low and deliberate: the first screen holds a name row, one plain line, a three-row statement in large flaps, two station buttons and a single "Now boarding" row, and nothing else. The board ground stays plain (owner, 2026-12-02: no background map, the hero was too busy). Depth comes from the flaps themselves, not from effects: no gradients, no glass, no glow.

One warm counterpoint lives on every page: an original station-master corgi in hand-drawn ink line, orange and cream, resting in the window's bottom-right corner. It is the only drawn character and keeps a palette of its own.

**Key Characteristics:**
- Board black ground, charcoal flaps with a hinge line, warm white ink.
- Amber means "now" and the primary action, and nothing else.
- Five muted-saturated line colours carry the identity of each case study.
- Barlow Condensed capitals for every sign; Public Sans for every sentence.
- Recreated product interfaces sit on a separate light app palette, always captioned as sample data.
- Motion is mechanical (flaps turning on a hinge); reduced motion shows final states.

## Colors

A warm near-black board, two charcoals for flaps, a warm white and a warm grey for ink, one amber signal, and five line colours; product illustrations and the corgi each bring a palette of their own.

### Primary
- **Platform Amber** (amber): "now" and the primary action. The "Now boarding" label, the current case study's flap title and number-plate lamp, the availability lamp on the contact board, the primary station button, and the "current / in progress / running" state inside recreated interfaces. The browser surfaces also take it: focus ring (2px solid, 3px offset), text selection (amber ground, board-black text) and the text caret.

### Secondary (line colours)
- **Teal, Red, Blue, Green, Violet Lines** (line-teal, line-red, line-blue, line-green, line-violet): one per case study, set by `data-line` and read as `var(--line)` inside it. Used on the row's number plate, the platform's section markers and domain pictogram, the roofs and tracks of its 3D scene, and its trains. A line colour is identity, never state.

### Neutral
- **Board Black** (board): page ground everywhere, and the text colour on amber.
- **Flap Charcoal** (flap): tile faces, sign plates, stack tags, hovered rows and the outline button's hover.
- **Hinge Charcoal** (flap-edge): the upper half of every tile, borders, section rules, row dividers, scrollbar thumb.
- **Flap Ink** (ink): headings, flap letters, body copy that matters, the active navigation mark.
- **Archive Grey** (dim): secondary copy, dates, archived departures, idle navigation, icons at rest.

### App palette (recreated interfaces only)
- **App Paper / Panel / Line / Ink / Dim** (app, app-panel, app-line, app-ink, app-dim) with **App Done** (app-done) and **App Alert** (app-alert): a light palette used only inside recreated product screens, so they read as another product placed on the board. Amber keeps its "now" meaning inside them. A product's own brand accent (Claude Sounds' terracotta) stays local to that one picture and is not a system colour.

### Corgi palette
- **Corgi Ink, Coat, Cream, Cream Shade, Inner Ear, Cap, Tongue** (corgi-*): only for the corgi, its ticket and its 3D stand-in on the platforms. Nothing else on the site borrows them.

### Print
Paper swaps board to white, ink to black, dim to #4a4a4a and flap-edge to #c8c8c8, at a 12.5px root size on A4.

### Named Rules
**The Now Rule.** Amber marks only what is current (role, availability, in-progress state) and the one primary action, plus the browser's focus ring, selection and caret. If it is not now and not the main action, it is not amber.

**The Line Identity Rule.** Each case study owns one line colour, carried on its number plate, markers, scene and trains; line colours never signal status.

**The Separate Palettes Rule.** Recreated interfaces use only the app palette and the corgi uses only corgi tokens; neither leaks onto the board.

## Typography

**Display Font:** Barlow Condensed 600 (with Arial Narrow, sans-serif)
**Body Font:** Public Sans Variable (with system-ui, sans-serif)

**Character:** Condensed station-signage capitals for every flap, sign, heading, button and navigation label, always uppercase with open tracking; a plain public-service sans for sentences.

### Hierarchy
- **Display** (600, letter at 1.3x tile width, tiles 30-74px wide): the large split-flap statement and the end-of-the-line flap; a platform's title flaps in amber when the study is current.
- **Display Small** (600, letter at tile width, tiles 20-30px wide): the name row and small flap rows.
- **Headline** (600, 1.75rem to 2.25rem from tablet, 0.08em, uppercase): board section headings, led by a Tabler pictogram on the home board or a line-colour ring on a platform.
- **Title** (600, 1.25rem to 1.5rem, 0.04-0.06em, uppercase): row titles, credential names, résumé employers; dates use tabular numerals in dim.
- **Button** (600, 1.25rem to 1.5rem, 0.08em, uppercase): station buttons.
- **Label** (600, 0.875rem to 1.125rem, 0.08-0.14em, uppercase): station bar, section menu, sign plates.
- **Body** (400, 1rem to 1.125rem): descriptions and case-study prose, held to 60-75ch.
- **Body Small** (400, 0.875rem, dim): details, captions, stack lists.

### Named Rules
**The Signage Rule.** Anything that names, labels or commands is Barlow Condensed uppercase with tracking; anything that explains is Public Sans in sentence case.

## Layout

A single content column with a fixed right gutter. From tablet (48rem) the right side reserves a section-menu column (10.5rem, 12rem from 64rem) that holds the quiet vertical section list, centred on the window's height, and at its foot the corgi's home; on phones there is no section menu and 4rem stays free at the bottom edge for the corgi. Left gutter is 1rem on phones, 2.5rem from tablet, 4rem from desktop.

The station bar on top (location or name left, Departures and Résumé right) is 5.5rem on phones (two rows) and 3.5rem from tablet, ruled off with a hinge-charcoal line. The first screen fills the window below it and ends on the "Now boarding" row; on laptop windows shorter than 56rem a short variant tightens it so that row still lands at the bottom edge.

Board sections are separated by a 2px hinge-charcoal rule and 4rem vertical padding (5rem from tablet). Departure rows are a four-column grid on desktop (date, title and detail, stack, sign) collapsing to two columns below 64rem. The résumé page is a centred 56rem sheet that prints on A4.

## Elevation & Depth

Flat board, physical flaps. Depth on the board comes from the tiles' own construction: a lighter upper half, a 1px board-black hinge line across the middle, and a 2px inset black bottom edge, as if each tile were a real plate. Nothing on the board floats, glows or blurs.

### Shadow Vocabulary
- **Flap edge** (`box-shadow: inset 0 -2px 0 #000`): every flap tile and the skip link.
- **Lifted overlay** (soft black drop, e.g. `0 18px 32px -12px rgb(0 0 0 / 0.8)`): only transient things lifted off the board: the row's hover preview of a recreated interface, the corgi's ticket, and the corgi while carried.

### Named Rules
**The Plate Rule.** Depth is drawn as a physical plate (hinge line, inset edge), never as gradient, glass or glow; soft shadows belong only to things momentarily lifted off the board.

## Shapes

Small, firm corners: tiles, tags and recreated-app chips at 0.25rem, buttons and sign plates at 0.375rem, lamps and markers fully round. Borders are 2px hinge charcoal for structure and 2px ink or amber on buttons. Recreated device frames (tablet, phone) take larger rounded bezels in hinge charcoal around the light app surface. Icons are Tabler line icons at stroke 1.5-1.75, sized 20-32px.

## Components

### Buttons (station buttons)
Solid, signage-lettered, tactile.
- **Shape:** gently rounded (0.375rem), 2px border.
- **Primary:** amber ground, board-black text ("Email me").
- **Outline:** board ground, 2px ink border, ink text ("Download résumé").
- **Hover / Focus:** primary turns ink; outline fills flap charcoal; 150ms ease-out. Pressing sinks 2px and scales to 0.98 (motion-safe only). Focus is the global amber ring. An inline icon nudges up on hover.

### Split-flap text
The signature. Each letter sits on its own tile; on load the statement's tiles turn through a fixed drum (blank, A-Z, period, digits, hyphen) at 65ms a step, the top half falling over the hinge while the bottom half lands, each stopping when its own letter comes up. Below tablet the words of every line flow together and wrap by word; from tablet each line holds its own row. Screen readers get the plain sentence. With reduced motion, or without scripts, final letters show at once.

### Sign plates
A flap-charcoal plate with a hinge-charcoal border: an optional platform number plate in the line colour (filled when live or now, ringed when archived), the status word, and a lamp (amber when now, ink when live, an empty ring when archived). The number plate ticks over a half-turn when its row is hovered or focused.

### Board rows
Departure, experience and credential rows divided by 1px hinge-charcoal rules; the whole row lights to flap charcoal under pointer or focus. Outbound links end in an up-right arrow that brightens and nudges diagonally. On desktop a departure row's hover shows a zoomed preview of its recreated interface.

### Navigation
- **Station bar:** Barlow labels, dim at rest, ink when hovered; the current page carries an ink underline on the bar's rule.
- **Section menu:** a quiet vertical word list on the right edge from tablet; the current section turns ink and gains a short ink tick before it. Absent on phones.

### Recreated interface
A product screen rebuilt in HTML/SVG on the light app palette inside a hinge-charcoal window or device frame, with invented sample data and the caption "Recreated illustration with sample data" in dim below. Screen readers get a one-line summary instead of every cell.

### Platform scene
A three.js architecture drawing per case study: services as stations, queues as sidings, messages as trains along tracks in the study's line colour. It reads its colours from the CSS tokens at runtime. With reduced motion trains stop and the scene rests at a fixed frame.

### Corgi
The station-master corgi in the window's bottom-right corner on every page, drawn in corgi tokens. It breathes, follows the cursor, can be petted, does tricks on click, naps when left alone, and can be dragged, trotting home when released. It is a keyboard-reachable button. Reduced motion keeps its poses without travel.

### Information desk
A chat panel built and styled to the board (amber action, Barlow labels), switched off by the `informationDesk` feature flag; while off nothing links to it and its route answers 404.

## Do's and Don'ts

### Do:
- **Do** keep amber for "now" and the primary action, and for the focus ring, selection and caret.
- **Do** give each case study one line colour and carry it through number plate, markers, scene and trains.
- **Do** set every sign, heading, label and button in Barlow Condensed 600 uppercase with tracking, and every sentence in Public Sans.
- **Do** use Tabler line icons for pictograms (domain, section, contact).
- **Do** build product visuals as recreated interfaces on the app palette with the caption "Recreated illustration with sample data".
- **Do** draw the corgi only from the corgi tokens.
- **Do** show final states under reduced motion: letters in place, trains stopped, corgi still.
- **Do** keep the board ground plain and the portrait a plain photo.

### Don't:
- **Don't** use gradients, glass, blur or glow anywhere.
- **Don't** use amber for decoration, identity or anything archived.
- **Don't** use emoji or any icon set other than Tabler.
- **Don't** put a background map or texture behind the board.
- **Don't** frame the portrait in flaps or give it a hinge line.
- **Don't** let app-palette or corgi colours leak onto the board, or line colours stand for status.
- **Don't** show real client screenshots of client work; recreate and caption them.

## Image Provenance

Every shipping raster, and where it came from:

- `public/images/portrait.webp` (440x440): the owner's own photo, cropped and exported with cwebp in task 15a; shown plain, no flap frame.
- `public/images/badges/aws-solutions-architect-associate.webp`, `aws-cloud-practitioner.webp` (240x240): Credly badge images from the old site's badge list, downloaded once and converted with cwebp (task 15d); each links to its verification URL.
- `public/images/badges/apollo-graph-developer-associate.svg`, `apollo-graph-developer-professional.svg`: Apollo's published badge SVGs, copied unchanged and checked for scripts and links (task 15d).
- `public/images/projects/cva-preview-screenshot.webp` (760x500): a real screenshot of the owner's own cva-preview product (its repository, commit 58917ed), converted with cwebp (task 15d).
- `public/images/projects/cva-preview-icon.svg`, `claude-sounds-icon.svg`: the owner's own app icons, copied unchanged from their repositories (task 15d).
- `og.png` (1200x630): not stored in `public/`; generated at build by `scripts/capture-og.ts`, a reduced-motion screenshot of the home page.
- `public/favicon.ico`: carried over from the previous site (task 1 kept it); its original source is unknown, owner to confirm.
