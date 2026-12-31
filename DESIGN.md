---
name: Infotech Systems and Solutions
description: Blue Hour — cool evening blues outside, lamp light inside, a 3D shop you can walk into and machines you can look inside.
colors:
  paper: "#ffffff"
  paper-night: "#131c30"
  ground-night: "#0b1120"
  sheet: "#f2f5fa"
  sheet-night: "#1c273f"
  mist: "#e4eaf3"
  mist-night: "#111a2f"
  haze: "#c8d4e7"
  haze-night: "#243658"
  sand: "#fbf3e5"
  sand-night: "#172138"
  glow: "#f3d9b1"
  glow-night: "#dbb888"
  lamp: "#f0c48a"
  ink: "#121c30"
  ink-soft: "#535e75"
  line: "#dee4ee"
  navy: "#182747"
  navy-night: "#f0c48a"
  link: "#2b4e8e"
  link-night: "#a9c1ec"
  steel: "#6b8abc"
  midnight: "#0d1526"
  field-navy: "#1b2b4d"
  brass: "#96621a"
  brass-night: "#ecbc7a"
  coal: "#121c30"
typography:
  display:
    fontFamily: "Anek, system-ui, sans-serif"
    fontSize: "clamp(2.125rem, 1.5rem + 2.3vw, 3.5rem)"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.022em"
  headline:
    fontFamily: "Anek, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 1.35rem + 1.5vw, 2.625rem)"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.022em"
  body:
    fontFamily: "Anek, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Anek, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.25
rounded:
  control: "10px"
  surface: "16px"
  board: "18px"
spacing:
  gutter-sm: "16px"
  gutter-md: "24px"
  gutter-lg: "32px"
  touch: "44px"
  button: "48px"
  header: "64px"
  page: "84rem"
components:
  button-main:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "5.6px 20px"
    height: "48px"
  button-whatsapp:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: "48px"
  button-paper:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.coal}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: "48px"
  surface:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
---

# Design System: Blue Hour

## Overview

The minute the lane turns blue and the shop is lit from inside. **Cool outside, lamp light inside:** the
walls, text and frames are evening blues; the one warm colour, lamp light, marks what is lit, open or
to be pressed on dark. Colour is never decoration.

Two pictures carry the site, both built in 3D. On the home page the visitor stands in the lane at the
shop's real time, with that hour's light and the gate open in shop hours. They can slide the clock through
the day and night, work the gate, and walk from shelf to shelf. On the repair pages a round lens looks through the cover of a machine: **Sold here.** outside,
**Fixed here.** inside. Take the cover off and every repair is there.

Day is `:root`, night is `.dark`. The tokens live in `src/app/globals.css`; `tailwind.config.ts` gives
them names. Never write a hex value or a Tailwind colour such as `red-600` in a component when a name
exists. (Dropped before this one: maroon and marigold read as old-fashioned; cobalt, lime, pink and coral
read as a kindergarten; graphite and navy was calm but had no idea of its own.)

## Colors

- **Grounds:** `stone` (the page), `paper` (cards, header), `sheet` (a quieter panel, a text box).
- **Shades:** `mist` for the top of a page and for picture plates, `haze` one step deeper, `sand` for the
  human parts: reviews, values, how a repair works. One shade per section, never two side by side.
- **Text:** `ink`, `ink-soft`. Running text is `ink`; `ink-soft` is for secondary notes.
- **Action and choice:** `brand` with `brand-ink`: the main button, the chosen tab, the current step.
- **Links on paper:** `aqua`.
- **Lamp light:** `lamp` is the main button and the chosen tab on dark, always with `coal` text. `glow` is
  the inside of an opened machine, a whole ground, only there. Neither is a text colour on white.
- **Brass (`warm`):** stars, "closing soon", warnings. As a tint with `ink` text, never as small text.
- **State:** `ok`, `danger`, as text on their own 10% tint. Always with a word, never colour alone.
- **WhatsApp:** a quiet button with the green icon. Only that icon is green, so the main button stays the
  loudest thing on the screen.
- **Dark blocks:** `.field-deep` (footer), `.field-navy` (the closing call), and any part in the class
  `dark` (the walk, its header, the assistant's top), which simply uses the night colours by day.
- Cards all look the same: paper, a thin line, a soft shadow. No card gets a colour of its own.
- The Insights chart uses blue, not green, for "answered", so it also works for colour-blind readers.

Contrast is at least 4.5:1 for text and 3:1 for large text, in both themes.

## Typography

- **Anek** for everything: one family drawn for Latin and Devanagari together, so Hindi and Marathi look
  as designed as English. `.font-display` is weight 600, slightly tight; text is 400 and 600.
- Three heading sizes: `.t-page`, `.t-section`, `.t-item`. They are classes, not `text-…` utilities,
  because `cn()` would drop those.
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

Shadows are soft and small, with a thin line around every card; only `.board`, open menus and the chat
float. No glow, no blur; the only gradient is the shade that keeps words readable on a picture. Depth comes from the 3D picture.

## Components

### Buttons

`.btn` with `.btn-main`, `.btn-wa`, `.btn-paper` or `.btn-line`; `.knob` for icon
buttons; `.link` for a text link with a 44px target. They press to 0.97. One main action per screen.

### Controls (`src/components/public/ui/`)

- `PillTabs`: the navy pill glides to the chosen tab. For filters, languages and steps.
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
- `PageHead`: the mist block at the top of an inner page. `ClosingCoupon`: the navy one at its end.
- `ProductCard`, and `ProductPicture` wherever a product is shown: the real photo; else a sample
  picture with the label "Sample picture"; else `PhotoPlate`, the brand name on a mist plate.
- Sample pictures (`public/samples/`, listed in `src/lib/sample-pictures.ts`) are 3D renders made for this
  site: one light, one pale blue-grey set, 4:3, no brand logos. An uploaded photo replaces them by itself.
  They never go into structured data or share images.
- `MoreAtTheShop`: a picture for each type of product with nothing listed; a click asks the assistant.
- Assistant (`src/components/public/chat/`): opens on the lit counter. "Something not working?" takes two
  taps, machine then problem, before anything has to be typed. Navy bubbles for the visitor; answers are plain
  text on paper, with a line saying what was checked. A booking is a midnight slip with its reference in
  lamp light. It follows the talk unless the reader scrolled up, and grows to a wide reading column.

### Stories: the shop walk and Inside Out

- Every step has Back, Next and tabs to jump to any step. The browser's Back button works.
- The lens follows the mouse or drifts by itself, and names the part under it; a click opens that repair.
- "Take the cover off" lets the lens grow over everything. The panel then holds the list and each repair.
- The first look frames the whole sign on any screen (`shop3d/framing.ts`); nothing is tuned per device.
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
  Its materials are real ones: limestone, charcoal, walnut, steel and navy. No idols, no people.
- The hours of the lane are one table (`HOURS` in `shop-scene.ts`): sky, sun, shop lamps, sign, bulbs. The
  gate follows the shop's real opening hours from the settings.
- The lens draws the machine twice, with and without its cover, only while it is on (`lens.ts`).
- `ACESFilmicToneMapping` lifts bright paint, so 3D colours are darker in code than on screen.
- After a colour change, make the still pictures in `public/walk/` and `public/og-image.jpg` again.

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

- No decorative gradients, glass, glow, thin grids, small capital labels above headings, or 01/02/03 numbering.
- No rows of identical icon cards, and no emoji as icons.
- No invented reviews, numbers or prices. No sample picture without its label.
- No motion that a customer has to wait for.
