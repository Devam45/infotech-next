---
name: Infotech Systems and Solutions
description: The Signboard — a Dombivli lane shop's own painted board, with the shop itself in 3D behind the gate.
colors:
  lane-sky: "#e9f3fa"
  lane-sky-night: "#1b0711"
  enamel: "#ffffff"
  enamel-night: "#2f0d1b"
  sheet: "#d6e8f4"
  sheet-night: "#42182a"
  ink: "#3a0a1c"
  ink-night: "#fdf3ec"
  ink-soft: "#613848"
  ink-soft-night: "#e0c2cb"
  line: "#b2cee0"
  line-night: "#623244"
  sign-maroon: "#6e1536"
  sign-blue: "#0a6fae"
  sign-blue-text: "#075a90"
  sky-text-night: "#8ccdf5"
  marigold: "#f7a600"
  marigold-night: "#f7ab14"
  mango-leaf: "#2f6b2a"
  mango-leaf-night: "#8ed080"
  alarm-red: "#bc2a12"
  alarm-red-night: "#ff8e74"
  whatsapp-green: "#0f7a6e"
  wall-maroon: "#430b20"
  wall-maroon-night: "#2b0614"
  wall-sky-night: "#063f66"
  letter-shade: "#8cc4e4"
typography:
  display:
    fontFamily: "Rozha One, Martel Sans, system-ui, sans-serif"
    fontSize: "clamp(2.4rem, 1.4rem + 4vw, 5rem)"
    fontWeight: 400
    lineHeight: 1.08
  headline:
    fontFamily: "Rozha One, Martel Sans, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 1.4rem + 3vw, 4rem)"
    fontWeight: 400
    lineHeight: 1.08
  body:
    fontFamily: "Martel Sans, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Martel Sans, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 700
    lineHeight: 1.25
rounded:
  board: "4px"
  button: "6px"
  surface: "8px"
  pill: "9999px"
spacing:
  gutter-sm: "16px"
  gutter-md: "24px"
  gutter-lg: "32px"
  touch: "44px"
  button: "52px"
  header: "64px"
  page: "84rem"
components:
  button-main:
    backgroundColor: "{colors.sign-maroon}"
    textColor: "{colors.enamel}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "5.6px 22.4px"
    height: "52px"
  button-whatsapp:
    backgroundColor: "{colors.whatsapp-green}"
    textColor: "{colors.enamel}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    height: "52px"
  button-paper:
    backgroundColor: "{colors.enamel}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    height: "52px"
  surface:
    backgroundColor: "{colors.enamel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
---

# Design System: The Signboard

## Overview

The site is the shop's own painted board: white enamel, oil-paint blue and maroon, marigold and mango
leaf. Behind the board is the shop, built in 3D: the visitor stands in the lane, the gate slides open,
and every shelf stop opens real stock. The repair pages take one machine apart, step by step.

Day (`:root`) is the lane in daylight. Night (`.dark`) is the same board under its lamp. The tokens
live in `src/app/globals.css`; `tailwind.config.ts` gives them names. Never write a hex value in a
component when a token exists. The fixed exceptions sit on paint that does not change at night:
`#3a0a1c` on marigold or white, and the sign colours in `PhotoPlate`.

## Colors

- **Grounds:** `stone` (lane sky), `paper` (enamel), `sheet` (a quieter panel).
- **Text:** `ink`, `ink-soft`. Running text is `ink`; `ink-soft` is for secondary notes.
- **Action:** `brand` with `brand-ink`. Maroon by day, lit marigold by night.
- **Marigold (`warm`)** marks the chosen thing: the tab, the step, the page you are on.
- **Links on paper:** `aqua` (sign blue as text).
- **State:** `ok`, `danger`. Always with a word, never colour alone.
- **WhatsApp:** `wa`, only for WhatsApp.
- **Walls:** `.field-sky`, `.field-maroon`, `.field-leaf` (white text), `.field-mari` (maroon text).
  A wall is one flat colour, edge to edge. Two walls of the same colour never touch.

Contrast is at least 4.5:1 for text and 3:1 for large text, in both themes.

## Typography

- **Rozha One** for headings, through `.font-display`. It has one weight: never add bold to it.
- **Martel Sans** for everything else, 400 and 700. Both faces were drawn for Devanagari and Latin,
  so Hindi and Marathi look as designed as English.
- `.painted` gives a heading its block shadow on paper, `.painted-light` on a wall. Headings only.
- Nothing smaller than 13px; running text 17px. Figures use `.tabular`.
- Hindi and Marathi get more line height from `:lang()`. Never fix the height of a box with text.

## Layout

- Content is at most `84rem` wide, with gutters of 16, 24 and 32px.
- **`wide:` / `narrow:`** (`src/lib/wide.ts`) decide where a 3D picture goes: beside the text when there
  is room, above it on phones and upright tablets. Use these for the picture pages, not `lg:`.
- Sticky things sit under the header at `var(--head)`.
- On phones the bottom belongs to one bar: Call, WhatsApp and Ask AI, or the story bar while a
  story is on screen. Never both.
- Phones first, from 360px. Nothing scrolls sideways except a tab row or a card row.

## Elevation & Depth

Shadows are soft and tinted maroon, and only under things that hang: `.surface`, `.board`, open
menus. No glow, no blur, no gradient. Depth comes from the 3D picture and from painted lettering.

## Components

### Buttons

`.btn` with `.btn-main`, `.btn-wa`, `.btn-paper`, `.btn-deep` or `.btn-line`; `.knob` for round icon
buttons; `.link` for a text link with a 44px target. They press to 0.97. One main action per screen.

### Controls (`src/components/public/ui/`)

- `PillTabs`: the marigold paint glides to the chosen tab. For filters, languages and steps.
- `SquashSwitch`: day and night.
- `HoldButton`: hold to confirm. For what cannot be undone. A keyboard can hold it too, and screen
  readers get a normal question instead.
- `ProgressButton`: the button becomes its own progress bar.
- `Magnetic`: leans towards the mouse. Only on the one main button of a page.
- `HeaderSearch`: opens out of its own icon. `CallMenu`: grows from the button that opened it.
- `.handoff`: while a new list loads, the old text turns to blocks and back, so nothing jumps.

### Boards and cards

- `.board`: blue frame with a maroon line inside. The first thing on a page, or a closing notice.
- `.surface`: a plain card. No card inside a card.
- `PageHead`: the wall at the top of an inner page.
- `ProductCard`; `PhotoPlate` when there is no photo: the brand painted as a dealer sign, with
  "Photo on request". Never a stand-in picture.
- `.toran`: marigolds and mango leaves along a top edge. At most once per page.

### Stories: the shop walk and the open machine

- Every step has Back, Next and tabs to jump to any step. The browser's Back button works.
- The machine switch (laptop, desktop, printer, CCTV) stays in reach at every repair step.
- What looks clickable in 3D is clickable, and also has a normal button with the same result.
- An item opens on its own board with its photo, facts, price wording and actions. "1 of 5" moves
  through the shelf. Escape or Close goes back to the shelf.
- All stock comes from the database. The 3D shelves never invent a product.

## 3D (`src/components/public/shop3d/`)

- Everything is modelled in code with three.js. No downloaded models or textures.
- The page works without it: a still from `public/walk/` shows first, and stays when WebGL is missing.
  On data saver or 2G the visitor is asked first (`use-3d.ts`).
- Load late, build in slices (`breathe()`), prepare shaders before the first frame, and sleep when the
  canvas is off screen. The picture size drops by itself on slow phones.
- One light with one shadow. Repeated parts are merged or instanced.
- Reduced motion: the camera cuts to the next stop instead of travelling.
- The room is this shop: the sign, the gate, the counter, the flame mouse mat. No idols, no people.

## Motion

- Only `transform`, `opacity` and `clip-path`. Controls take 160 to 340ms; `--out` to enter, `--in-out`
  to move, `--pop` for the switch.
- `.enter` and `.hang-in` run on load, `.rise` and `.brushed` on scroll. Content is visible without them.
- Hover effects only for a real mouse. Everything has a still version for reduced motion.

## Do's and Don'ts

### Do

- Say it in one plain sentence, in all three languages.
- Show the way back on every screen.
- Look at each change at 360px, on a tablet and on a wide screen, by day and by night.

### Don't

- No gradients, glass, glow, thin grids, small capital labels above headings, or 01/02/03 numbering.
- No rows of identical icon cards, and no emoji as icons.
- No invented reviews, numbers, prices or photos.
- No motion that a customer has to wait for.
