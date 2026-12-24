---
name: Infotech Systems and Solutions
description: Loud and clear — flat blocks of cobalt, lime, pink and coral around a 3D shop you can walk into.
colors:
  ground: "#ffffff"
  ground-night: "#0c0c1a"
  paper: "#ffffff"
  paper-night: "#191930"
  sheet: "#eff0f8"
  sheet-night: "#282846"
  ink: "#12112b"
  ink-night: "#f7f7ff"
  ink-soft: "#545470"
  ink-soft-night: "#bbbcd8"
  line: "#d6d8e8"
  line-night: "#3e3e62"
  cobalt: "#2b3cff"
  cobalt-night: "#2330d6"
  cobalt-text: "#2231e0"
  cobalt-text-night: "#a8b2ff"
  acid: "#c9ff3b"
  bubble: "#ff9edb"
  coral: "#ff623e"
  sky: "#5fd7ff"
  coal: "#12112b"
  ok: "#097a3c"
  ok-night: "#62de94"
  danger: "#ce2020"
  danger-night: "#ff8a80"
  whatsapp-green: "#25d366"
typography:
  display:
    fontFamily: "Anek, system-ui, sans-serif"
    fontSize: "clamp(2.75rem, 1.4rem + 5.4vw, 6.25rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Anek, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 1.4rem + 3vw, 4rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Anek, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Anek, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 700
    lineHeight: 1.25
rounded:
  tile: "16px"
  surface: "24px"
  board: "28px"
  photo: "32px"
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
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "5.6px 24px"
    height: "52px"
  button-whatsapp:
    backgroundColor: "{colors.whatsapp-green}"
    textColor: "{colors.coal}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: "52px"
  button-paper:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.coal}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: "52px"
  surface:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
---

# Design System: Loud and Clear

## Overview

Clean white, deep ink, and whole blocks of loud colour: cobalt, lime, pink and coral. One heavy, wide
typeface says things once, large. In the middle is the shop, built in 3D: the visitor stands in the lane,
the gate slides open, and every shelf stop opens real stock. The repair pages take one machine apart.

Day is `:root`. Night (`.dark`) keeps the same loud colours on near-black, and lime becomes the action.
The tokens live in `src/app/globals.css`; `tailwind.config.ts` gives them names. Never write a hex value
in a component when a name exists. Paint that is the same day and night has fixed names: `coal`,
`cobalt`, `acid`, `bubble`, `coral`. (The painted-signboard look before this one, with Rozha One, maroon
and marigold, was dropped: it read as old-fashioned.)

## Colors

- **Grounds:** `stone` (the page), `paper` (cards, header), `sheet` (a quieter panel, a text box).
- **Text:** `ink`, `ink-soft`. Running text is `ink`; `ink-soft` is for secondary notes.
- **Action:** `brand` with `brand-ink`. Cobalt by day, lime by night.
- **Lime (`warm`)** marks the chosen thing: the tab, the step, the page you are on.
- **Links on paper:** `aqua` (cobalt as text).
- **State:** `ok`, `danger`. Always with a word, never colour alone.
- **WhatsApp:** `wa`, only for WhatsApp, with `coal` text.
- **Blocks:** `.field-cobalt` and `.field-coal` (white text); `.field-acid`, `.field-bubble` and
  `.field-coral` (coal text). A block is one flat colour, edge to edge. Two of the same never touch.
- White text goes only on cobalt and coal. On every other loud colour the text is coal.

Contrast is at least 4.5:1 for text and 3:1 for large text, in both themes.

## Typography

- **Anek** for everything: one family drawn for Latin and Devanagari together, so Hindi and Marathi look
  as designed as English. `.font-display` is its heavy, slightly wide, tight end; text is 400 and 700.
- The files in `src/app/fonts/` are cut down by `slim.py` there: the Devanagari one loads only on pages
  that use it, and the rupee sign has a 1 KB file of its own.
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

Shadows are soft, and only under things that float: `.surface`, `.board`, open menus, the chat. No
glow, no blur, no gradient. Depth comes from the 3D picture and from colour against colour.

## Components

### Buttons

`.btn` with `.btn-main`, `.btn-wa`, `.btn-paper`, `.btn-deep` or `.btn-line`; `.knob` for round icon
buttons; `.link` for a text link with a 44px target. They press to 0.97. One main action per screen.

### Controls (`src/components/public/ui/`)

- `PillTabs`: the lime pill glides to the chosen tab. For filters, languages and steps.
- `SquashSwitch`: day and night.
- `HoldButton`: hold to confirm. For what cannot be undone. A keyboard can hold it too, and screen
  readers get a normal question instead.
- `ProgressButton`: the button becomes its own progress bar.
- `Magnetic`: leans towards the mouse. Only on the one main button of a page.
- `HeaderSearch`: opens out of its own icon. `CallMenu`: grows from the button that opened it.
- `.handoff`: while a new list loads, the old text turns to blocks and back, so nothing jumps.

### Boards and cards

- `.board`: the big white card a page or a 3D stop talks from.
- `.surface`: a plain card. No card inside a card.
- `PageHead`: the colour block at the top of an inner page. `ClosingCoupon`: the coral one at its end.
- `ProductCard`; `PhotoPlate` when there is no photo: the brand set large on one of the `PAINTS`, with
  "Photo on request". Never a stand-in picture.
- Chat: cobalt head with the greeting, four coloured question tiles, cobalt bubbles for the visitor and
  `sheet` bubbles for the answers. It opens at the top; it follows the talk only once there is one.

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
- The room is this shop: the sign in its red, white and blue, the gate, the counter, the flame mouse mat.
  Its paint is the site's palette. No idols, no people.

## Motion

- Only `transform`, `opacity` and `clip-path`. Controls take 160 to 340ms; `--out` to enter, `--in-out`
  to move, `--pop` for the switch.
- `.enter` and `.hang-in` run on load, `.rise` on scroll. Content is visible without them.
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
