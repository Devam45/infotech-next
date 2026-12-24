---
name: Infotech Systems and Solutions
description: A neighbourhood computer shop's demo table — switched-on laptops on white laminate, walls lit by their screens.
colors:
  iss-blue: "#2457e6"
  iss-blue-night: "#82a6ff"
  aqua: "#008caf"
  iris: "#7b2ff7"
  warm-amber: "#f59e0b"
  whatsapp-green: "#0f7a6e"
  stock-green: "#15803d"
  alarm-red: "#c81e3c"
  screen-coral-a: "#ff4d6d"
  screen-coral-b: "#ffb703"
  screen-violet-a: "#7b2ff7"
  screen-violet-b: "#00c2ff"
  screen-mint-a: "#00a676"
  screen-mint-b: "#c6f432"
  screen-sunset-a: "#ff7a00"
  screen-sunset-b: "#ff2e93"
  wall-coral: "#ffe4e0"
  wall-violet: "#ece4ff"
  wall-mint: "#daf6e9"
  wall-sunset: "#ffecd6"
  wall-coral-night: "#340e1a"
  wall-violet-night: "#201242"
  wall-mint-night: "#082a20"
  wall-sunset-night: "#361c08"
  showroom-floor: "#f4f2f8"
  showroom-floor-night: "#0e0c14"
  card-stock: "#ffffff"
  card-stock-night: "#1c1826"
  sheet: "#ece9f3"
  sheet-night: "#262134"
  ink: "#16131f"
  ink-night: "#f5f3fb"
  ink-soft: "#4e4860"
  ink-soft-night: "#b8b1cc"
  hairline: "#dad5e6"
  hairline-night: "#3e3752"
  field-stroke: "#c8c2d8"
  bezel-black: "#0b0b11"
  aluminium: "#c7ccd6"
typography:
  display:
    fontFamily: "Bricolage Grotesque, Hind, system-ui, sans-serif"
    fontSize: "clamp(2.3rem, 0.9rem + 3.6vw, 4.25rem)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Bricolage Grotesque, Hind, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 1.4rem + 3vw, 4rem)"
    fontWeight: 800
    lineHeight: 1.07
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Bricolage Grotesque, Hind, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.03em"
  price:
    fontFamily: "Bricolage Grotesque, Hind, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 800
    lineHeight: 1.25
    fontFeature: '"tnum" 1'
  body-lead:
    fontFamily: "Hind, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.625
  body:
    fontFamily: "Hind, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Hind, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  screen: "4px"
  sm: "10px"
  xl: "12px"
  lg: "14px"
  2xl: "16px"
  surface: "20px"
  3xl: "24px"
  4xl: "32px"
  pill: "9999px"
spacing:
  gutter-sm: "16px"
  gutter-md: "24px"
  gutter-lg: "32px"
  section: "96px"
  section-lg: "128px"
  touch: "44px"
  header: "56px"
components:
  button-primary:
    backgroundColor: "{colors.iss-blue}"
    textColor: "{colors.card-stock}"
    typography: "{typography.body}"
    rounded: "{rounded.xl}"
    padding: "0 20px"
    height: "44px"
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.card-stock}"
    rounded: "{rounded.xl}"
    padding: "0 20px"
    height: "44px"
  button-whatsapp:
    backgroundColor: "{colors.whatsapp-green}"
    textColor: "{colors.card-stock}"
    rounded: "{rounded.pill}"
    padding: "0 24px"
    height: "48px"
  button-outline:
    backgroundColor: "{colors.card-stock}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "0 20px"
    height: "44px"
  button-ask-ai:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.iss-blue}"
    rounded: "{rounded.xl}"
    padding: "0 14px"
    height: "44px"
  ask-field:
    backgroundColor: "{colors.card-stock}"
    textColor: "{colors.ink}"
    rounded: "{rounded.2xl}"
    padding: "0 20px"
    height: "56px"
  spec-tag:
    backgroundColor: "{colors.card-stock}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.xl}"
    padding: "24px 16px 12px"
  product-card:
    backgroundColor: "{colors.card-stock}"
    textColor: "{colors.ink}"
    rounded: "{rounded.3xl}"
    padding: "8px"
  example-chip:
    backgroundColor: "{colors.card-stock}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  nav-link:
    textColor: "{colors.ink-soft}"
    typography: "{typography.body}"
    padding: "0 16px"
    height: "44px"
  nav-link-active:
    textColor: "{colors.ink}"
---

# Design System: Infotech Systems and Solutions

## Overview

**Creative North Star: "The Demo Table"**

The public site is the shop's display table seen from the customer's side of the counter. Brushed-aluminium laptops stand open and switched on along a white laminate table with a visible front edge; every screen shows a vivid two-hue demo wallpaper, and the wall behind takes the light of whichever screen is in focus. Product facts hang off the units on card-stock spec tags tied to coiled security cables. The world is built in CSS and SVG, not photographs or renders: the laptops, the table, the dealer stickers and the cables are drawn materials, and every word on a screen or tag is live text.

Density is low on the public side: one idea per wall, generous section padding, a single large display headline per section, and real stock with real price ranges in tabular figures. Colour is strong in both themes. By day the walls are pale screen tints; after hours (dark theme) the shop lights are off and the same walls glow deep with screen colour. The laminate stays white by day and reads dim and lit-from-the-screens at night.

The owner admin (`src/app/(admin)`) is an Operate surface. It inherits only the token layer (shadcn variables mapped onto the same palette, radius and focus ring) and was not redesigned into this world; do not bring laptops, walls or tags into it.

**Key Characteristics:**

- Four screen hue pairs (coral, violet, mint, sunset), each paired with a wall tint for both themes.
- CSS 3D demo laptops: dimmed when idle, full brightness with light spilling onto table and wall when awake.
- Card-stock spec tags with a punched hole, a unit number, and tabular figures.
- Bricolage Grotesque at extra-bold for display, Hind for every language's body text.
- Violet-black tinted shadows; white laminate; ISS blue for actions and focus.
- Motion is movement only, never opacity; reduced motion gets a static, swipeable table.

## Colors

A cool lilac-grey showroom ground and white card stock, carried by one action blue and lit section by section with four saturated screen pairs.

### Primary

- **ISS Blue** (`iss-blue`; night `iss-blue-night`): buttons, links, the focus ring, text selection, the caret, the "Ask AI" tint. White text on it passes AA. In dark theme it lightens and takes dark ink text.

### Secondary

- **Aqua** (`aqua`) and **Iris** (`iris`): chart companions and the iris stop of the assistant gradient. Supporting roles only, never a second action colour.
- **The Assistant Gradient** (blue `#2457e6` → iris `#7b2ff7` → magenta `#c01f73`, 125deg): the one fill reserved for the AI assistant — chat header, user bubbles, send button, chat FAB, the mobile dock's Ask item. It carries white text in both themes.

### Tertiary: the screens

- **Coral → Amber**, **Violet → Cyan**, **Emerald → Lime**, **Orange → Pink** (`screen-*-a` / `screen-*-b`): demo wallpapers on laptop screens, and the light spill on table and wall. These are light sources, not UI colours: they appear on screens and as blurred glow, never as button or text fills.
- **Wall tints** (`wall-*`, `wall-*-night`): section grounds. Each wall carries its screen's pair as glow variables so anything on it can borrow that light.

### Neutral

- **Showroom Floor** (`showroom-floor`): page ground and the footer.
- **Card Stock** (`card-stock`): cards, tags, fields, the header glass base.
- **Sheet** (`sheet`): image wells, hover fills, muted chips.
- **Ink** and **Ink Soft** (`ink`, `ink-soft`): headings and body; ink-soft is the secondary text (7.6:1 on white).
- **Hairline** (`hairline`) and **Field Stroke** (`field-stroke`): dividers at 60–70% alpha; input borders.
- **Bezel Black** and **Aluminium** (`bezel-black`, `aluminium`): laptop materials only.
- **Status:** `stock-green` for in stock and "open now", `alarm-red` for out of stock and destructive actions, `warm-amber` for chart and rating warmth, `whatsapp-green` exclusively for WhatsApp actions.

### Named Rules

**The Screen-Light Rule.** A public section's ground is either one of the four wall tints or the showroom floor. Never pure white, never navy. Saturated colour arrives as light from a screen, not as painted panels.

**The Four Screens Rule.** There are four hue pairs. A new section or page laptop takes one of them; it does not invent a fifth. Adjacent walls use different pairs.

**The One Blue Rule.** ISS blue is the only action colour. WhatsApp green appears only on WhatsApp actions; the assistant gradient only on assistant entry points.

## Typography

**Display Font:** Bricolage Grotesque (falls back to Hind, then system-ui)
**Body Font:** Hind (Latin and Devanagari in one family)

**Character:** A shop-sign grotesque, set extra-bold and tightly tracked, over a plain, warm text face that renders English, Hindi and Marathi with one voice.

### Hierarchy

- **Display** (800, clamp 2.3–4.25rem, 0.98): the home headline only, top-left of the first viewport.
- **Headline** (800, clamp ~2.1–4.5rem, 1.07, -0.03em): one per section, left-aligned beside its laptop or object, centred only in the closing call.
- **Title** (700, 18–20px): product names, tag titles, screen titles.
- **Price** (display 800, 18px, tabular): price ranges on cards and tags.
- **Body lead** (400, 18–20px, relaxed 1.625): section subtitles, max ~60ch.
- **Body** (400, 15px, 1.55): UI text, card specs, nav.
- **Label** (500–600, 13px): unit numbers, stock state, hints, photo-on-request notes. Sentence case.

### Named Rules

**The Tabular Tag Rule.** Every figure a customer compares — prices, stock counts, unit numbers, hours — is set in tabular numerals.

**The Devanagari Rule.** Under `lang="hi"` or `lang="mr"` body line height rises to 1.7, headings to 1.3, and heading tracking returns to 0. Never condense Devanagari.

## Layout

Content sits in a 1280px column (`max-w-7xl`) with 16 / 24 / 32px gutters at mobile / sm / lg. Sections are full-bleed walls with 96px vertical padding, 128px from lg. The usual section is a two-column split at lg (text column against a larger object column, ratios around 1 : 1.3), stacking on phones. The header is 56px, sticky, glass.

The home table is the one structural exception. At lg and up the four laptops stand in one row and the page scrolls normally (a pinned scroll-walk was removed in Dec 2026: visitors felt the page stick); pointing at a unit wakes it. On phones the same units form a horizontal snap row; the centred unit is awake. Product rows reuse the same laminate under a snap row that becomes a four-column grid at lg.

Inner pages do not repeat the laptop. Contact shows the shop's visiting card and About a founding-year stamp beside the title (lg only, decorative, from settings); Gallery and FAQ lead with their own content. The home "ask" section shows the chat window itself, and the brands section is the pegboard wall (see Spec Tag). Real shop photographs (`src/lib/photos.ts`) sit in fixed places: the counter in the home owner panel, the shelves on About, the signboard and the lane board on Contact.

Touch targets are at least 44px everywhere; the mobile dock sits above the safe-area inset and slides away while the home table is on screen.

## Elevation & Depth

Depth is physical: objects sit on a table and cast tinted shadow, screens cast coloured light. Shadows use a violet-black shadow colour (`40 20 70` by day, pure black at night), never neutral grey. Surfaces rest with a soft shadow and lift on hover.

### Shadow Vocabulary

- **Soft** (`0 1px 2px rgb(var(--shadow-color)/.05), 0 12px 32px -12px rgb(var(--shadow-color)/.18)`): chips, fields, pills, the generic card.
- **Card stock** (`0 2px 4px rgb(var(--shadow-color)/.06), 0 18px 40px -18px rgb(var(--shadow-color)/.28)`): product cards, tags, the owner panel.
- **Lift** (`0 2px 4px rgb(var(--shadow-color)/.06), 0 28px 56px -18px rgb(var(--shadow-color)/.30)`): hover state of cards, the mobile dock, the palm-rest panel.
- **Glow** (`0 10px 30px -8px rgb(var(--c-accent)/.55)`): primary blue and assistant-gradient actions only.
- **Screen spill**: an 18px-blurred radial of the screen's first hue under each laptop (25% idle, 85% awake) and a larger blurred pool on the wall behind the focused unit.

### Named Rules

**The Lit-By-Screens Rule.** Coloured light comes from a screen and lands on the table or wall below and behind it. Nothing else glows except blue actions.

**The Glass Front Rule.** Frosted glass (78% card stock, saturate 170%, blur 18px) belongs to the shop's front only: header, mobile dock, and small chips laid over images. Below lg the glass is an almost solid pane (96% card stock, no backdrop blur): the blur was redrawn on every scroll frame and made mid-range phones stutter.

## Shapes

Soft, physical corners. Radii form a ladder: screen glass 4px; buttons, tags and the Ask AI button 12px; fields and the generic card 16px; card stock surfaces 20px; product cards 24px; large panels (owner, palm rest) 32px; WhatsApp actions, chips and status badges fully round. The laptop lid is 14px at the top and 5px at the hinge; the deck is 18px at its front corners.

Recurring silhouettes: the open laptop (lid at 6–14deg lean, deck at 60deg), the spec tag below its laptop, the white laminate with a 14px front edge, and dealer stickers slightly tilted on aluminium.

## Components

### Buttons

Rounded, confident, 44px tall; they lift 2px on hover and press in on active (scale 0.98).

- **Shape:** gently rounded (12px); WhatsApp and closing-call pills fully round.
- **Primary:** ISS blue, white text, 15px semibold, 20px side padding, blue glow.
- **Ink:** ink fill with card-stock text, soft shadow; used for Ask submit and secondary strong actions.
- **WhatsApp:** WhatsApp green pill, 48px, white text with the message icon.
- **Outline:** card stock with field stroke; hover tints the border blue and fills sheet.
- **Ask AI:** blue at 10% over the card, blue text, sparkles icon; fills solid blue on hover.
- **Focus:** the global ring — 2px ISS blue outline, 3px offset — on every control.

### Chips

- **Example questions:** card-stock pills, 44px, soft shadow; hover inverts to ink with card-stock text.
- **Labels over images:** glass pills, 13px semibold ink ("Featured", "Refurbished").
- **Stock state:** 13px medium text with a 6px dot in stock-green or alarm-red.

### Cards / Containers

- **Corner Style:** 24px for product cards (8px inset frame, 16px image well); 16px for the generic card primitive.
- **Background:** card stock; image wells in sheet.
- **Shadow Strategy:** card stock at rest, lift on hover with a 4px rise (see Elevation).
- **Border:** 1px hairline at 60–70% alpha; a hairline divider above the price row.
- **Missing photo:** the well becomes a typographic plate (`PhotoPlate`) — the brand set huge in white display 800 on a demo-screen wallpaper, the same hue for the same brand, with "Photo on request". Cards and the product page use the same plate (Dec 2026; the 25%-blue version was hard to read). Never a stand-in image.

### Inputs / Fields

- **Style:** card stock, 1px hairline, 16px radius, 56px tall in the hero, soft shadow, placeholder in ink-soft.
- **Focus:** border turns ISS blue; the caret is blue.
- **On a screen:** the Ask field shown inside a laptop screen is a white 16px-radius bar with an ink send button, fixed light in both themes because it is screen content.

### Navigation

- **Header:** glass, 56px; logo on a white plate, shop name in display semibold 18px; links 15px ink-soft, active link semibold ink with `aria-current`; a hairline appears under the header once scrolled.
- **Mobile:** a glass dock (16px radius, lift) pinned to the bottom with Call, WhatsApp and Ask; it slides out while the home table is in view.

### Demo Laptop (signature)

CSS 3D laptop: black glass lid in an aluminium rim with camera dot and hinge bar; brushed-aluminium deck with a keyboard well, trackpad, a dealer sticker and a power LED. The screen is a two-hue wallpaper with a diagonal glass reflection and real HTML content. Idle units sit at 80% brightness with a 14deg lean; the awake unit straightens to 6deg (900ms springy ease), goes to full brightness, its LED turns green, and its light spills onto the table. Nothing loops: the wallpaper stays still (a looping drift repainted every frame). Screen text is sized to the screen (`cqw`), and below 16rem of screen width only the title shows.

### Spec Tag (signature)

Card-stock tag, 12px radius, set just below its laptop on the table (the security cables were removed in Dec 2026: on phones they read as a wire hanging off the next laptop). Contents: unit number top-right (13px tabular, ink-soft), title in display 700, stock count and price range in tabular figures, and a blue "open" link. On the brands pegboard (`.pegboard`, hardboard with punched holes) each authorized brand hangs as a tag on a chrome peg (`.peg`) with its live stock and price range, links to the inventory filtered by brand, and swings when hovered or focused. After hours it stays light card stock (re-scoped darker ink tokens) so it reads as paper under screen light.

### Counter and Table

White laminate with a glossy top highlight and a 14px front edge casting a tinted shadow; dim grey laminate after hours. `OnCounter` places a single laptop on a stretch of it.

## Do's and Don'ts

### Do:

- **Do** paint each public section with one wall tint and let its object (laptop, palm rest, card) borrow that wall's screen pair.
- **Do** put live text on screens and tags; every unit on the table is a real link.
- **Do** show real stock and price ranges in tabular figures on card stock.
- **Do** keep entrances to transform only (`rise` 22px, `enter` 700ms, cubic-bezier(0.16, 1, 0.3, 1)) so text is readable on every frame.
- **Do** give every reduced-motion or no-script visitor the static swipe row with the centred unit awake.
- **Do** use the typographic plate when a product has no photo. Shop photographs in `public/photos` are real ones, edited only for crop, level and light.
- **Do** keep 44px minimum touch targets and the single blue focus ring.

### Don't:

- **Don't** use pure white or navy as a section ground (The Screen-Light Rule).
- **Don't** use screen hues as button, text or border fills; they are light, not paint.
- **Don't** use grey shadows; use the violet-black shadow colour.
- **Don't** fade text in with opacity on entrance.
- **Don't** generate photographs or renders of the shop, Rahul, the counter or products; the world is drawn in CSS and SVG.
- **Don't** set small uppercase tracked labels above headlines; the unit number on the tag is the only small label beside a title.
- **Don't** condense or negatively track Devanagari.
- **Don't** carry laptops, walls or tags into the owner admin; it uses the tokens only.
