# Avatar

Source: Paper file "Charming glow", page "Display & Navigation", row "Avatar" (boards `_Introduction · Avatar`, `Avatar`, `_Agent Spec · Avatar`). Component: Paper `Cb1F`. Doc chrome as on Button: "Weft DSL / Documentation" top bar, "Blade AI" product label, eyebrow "Display · Avatar".

**What it is.** A small tile that says who is behind a line of work: the signed-in person (`.sb-avatar` in `app/SideNav.tsx`, 22 px) and the Person and Ronin actors of the activity feed (`.act-av` in `app/cards.tsx`, 16 px). A bank (`.act-av.bank`) is an Icon, not an Avatar, and will be documented with Icon. `.avatar` (28 px) and `.rail-avatar` (26 px) are older variants. The name and the props follow Razorpay Blade (**Avatar**: `name`, `size`, `variant`, `icon`). A control that opens a profile is a Button that holds an avatar.

## Props & Tokens

### Props

| Option (code name) | What it does | Kind | Choices (code values) | Default |
|---|---|---|---|---|
| Name (`name`) | Full name or initials. Initials are derived: first letter of the first and last word, or the first two letters of one word, in capitals. Blade prop name. | Text | — | `'RC'` |
| Icon (`icon`) | The Blade mark that replaces the initials. **Invented value set**: Blade takes an icon component, this app needs only the Blade mark. | Choice | None (`none`), Ronin (`ronin`) | None (`'none'`) |
| Size (`size`) | Tile size. Blade prop and names, this app's pixels: Blade's own pixel sizes differ. | Choice | Xsmall 16 (`xsmall`), Small 22 (`small`), Medium 28 (`medium`) | Small (`'small'`) |
| Variant (`variant`) | The silhouette. Blade prop and values. | Choice | Circle (`circle`), Square (`square`) | Circle (`'circle'`) |
| Emphasis (`emphasis`) | Subtle is the grey tile; intense is the near-black tile used for Ronin. **Invented for this app**, Blade Avatar has no dark tile. | Choice | Subtle (`subtle`), Intense (`intense`) | Subtle (`'subtle'`) |
| Kind (`kind`) | Deprecated single prop kept so the existing instances look the same. When it is not `none` it overrides `name`, `icon`, `variant` and `emphasis`. | Choice | `none`, `user`, `ronin`, `bank` (bank only keeps the old Components-page instance rendering) | `'none'` |
| Initials (`initials`) | Deprecated. Used when `kind` is `user`. | Text | — | `'RC'` |

Numeric `size` values 16, 22 and 28 are still accepted (deprecated) so old instances keep rendering.

Old `kind` to new props: `user` = `name` (initials), circle, subtle; `ronin` = `icon="ronin"`, square, intense; `bank` renders the bank glyph on no fill and is not public API: the glyph is an Icon, not an Avatar.

Not built: Blade's `color` (neutral, primary, positive, negative, notice, information), `src`, `alt` and `href`. Every avatar in this app is neutral, has no photo and is not a link.

### Tokens

| Part | Style (plain name → CSS variable) | Notes |
|---|---|---|
| Person fill | Surface / Background / Gray / Strong → `--surface-background-gray-strong` | zinc-300. App `#dcdcde`. |
| Person initials | Surface / Text / Gray / Subtle → `--surface-text-gray-subtle` | Inter semibold, 0.01em. |
| Ronin fill | Surface / Background / Gray / Inverse → `--surface-background-gray-inverse` | Intense emphasis. App `#0e0e0e`. |
| Ronin mark, intense initials | Surface / Icon / Static White / Normal → `--surface-icon-static-white-normal` | There is no static-white text token, so initials on the dark tile use the icon token. |
| Ronin mark on a light tile | Surface / Icon / Gray / Normal → `--surface-icon-gray-normal` | |
| Circle radius | Radius / Pill → `--radius-pill` | |
| Square radius | `round(size / 4)` px (4, 5.5, 7) | Raw value, no radius token. App uses `border-radius: 4px` at 16 px. |
| Sizes | 16 / 22 / 28 px square, no shrink | |
| Initials type | 8 / 9.5 / 11 px, line 10 px, weight 600 | Raw sizes: the type tokens start at 11 px. |
| Glyph size | Ronin mark 56 % of the tile, bank glyph 82 %, rounded | |
| Container, elevation | None: no border or shadow | Flat on purpose: nothing here can be pressed. |

Raw values left in the component: the font sizes 8 and 9.5 px, the square radius and the glyph ratios. The app CSS still uses hex (`#dcdcde`, `#e4e4e6`, `#7a7a7d`, `#0e0e0e`, `#fff`) that the Paper tokens replace.

## Variations

Two kinds, documented as two sections: **Person** and **Ronin**.

| Meaning | Props | Code |
|---|---|---|
| Person | Circle, initials | `<Avatar name="Romeet Chatterjee" />` |
| Ronin (agent) | Square, dark, Blade mark | `<Avatar icon="ronin" variant="square" emphasis="intense" />` |

Sizes: `xsmall` 16 px in feeds, `small` 22 px in the sidebar, `medium` 28 px in profile headers.

## States

A static label: no hover, focus, pressed, selected, disabled or loading state.

| State | Behaviour |
|---|---|
| Default | The only state. Flat, no shadow. |
| Hover | No change. The sidebar avatar shows a tooltip, which is the Tooltip component. |
| Focus | Not focusable, not in the tab order. |

## Usage guidelines

### Label, not action

**Do** Use it to show who acted.
**Don't** Use it as a button or a link. Wrap it in a Button.

### Name beside it

**Do** Write the actor next to the avatar, so the tile is never the only cue.
**Don't** Rely on the shape or the fill alone to say who acted.

### One kind, one look

**Do** Keep Ronin as the only dark square and a person as the grey circle.
**Don't** Add a border, a shadow or a colour per person, or use the dark tile for a person.

### Not for a bank

**Do** Use Icon for a bank or any plain glyph.
**Don't** Use Avatar for a bank or any other plain glyph.

### Size

**Do** Pass the full name and let the component derive two letters; pick the next size when the tile is too small.
**Don't** Stretch the tile with CSS or pass three letters.

## Content guidelines

Pass the full name (`Romeet Chatterjee` gives `RC`). One word gives its first two letters. Never pass lower case or three letters.

## Platforms

Web only. A fixed square that never shrinks (`flex-shrink: 0`).

## Accessibility

- A person avatar is `aria-hidden="true"` when the name is written next to it.
- Ronin tiles with no name beside them use `role="img"` and an `aria-label` (`Ronin`, `You`). The app already sets these.
- Not focusable. Inside a button, the button takes the standard focus ring.
- Colour and shape are never the only cue: the name or the label says who acted (WCAG 1.4.1).

### Colour contrast

Measured from the token values against WCAG 2.2: 4.5:1 for text, 3:1 for glyphs. Surfaces: white, zinc-50, zinc-100.

| Part | Style | White | zinc-50 | zinc-100 | Target | Result |
|---|---|---|---|---|---|---|
| Initials on person fill | `--surface-text-gray-subtle` (#52525C) on `--surface-background-gray-strong` (#D4D4D8) | 5.22 on the fill | | | 4.5 | Pass |
| White mark on Ronin tile | `--surface-icon-static-white-normal` on `--surface-background-gray-inverse` (#09090B) | 19.9 on the fill | | | 3 / 4.5 | Pass |
| Person tile edge | `--surface-background-gray-strong` | 1.48 | 1.42 | 1.34 | none | Decorative, the name is the cue |
| Ronin tile edge | `--surface-background-gray-inverse` | 19.9 | | 18.1 | 3 | Pass |

No fix was needed.

## Design reasoning

The context is finance operations: scanning an activity feed for what the user did and what the agent did for them.

### Choosing it

| Situation | Reasoning |
|---|---|
| Who acted | A circle is a person and a square is a system or an agent. The silhouette is read before the fill or the glyph, so it works at 16 px and in greyscale (Gestalt shape similarity). |
| Something to press | A button that holds an avatar owns the press and the focus ring. A tile that looks pressable but is not breaks NN/g signifiers. |

### Per part

| Part | Reasoning |
|---|---|
| Container | A quiet grey fill so a column of tiles does not compete with the text. The dark fill is spent once, on Ronin, so the agent's lines are found at a glance. |
| Initials | Two capitals in semibold Inter, the most a small tile can hold and still read. |
| Mark | An agent has no name to abbreviate, so Ronin carries the Blade mark instead of initials. |
| Placement | First on the row, 8 px before the name, centred on the text line, so a feed scans down one lane and the row height does not change. |

### Per state

| State | Reasoning |
|---|---|
| Default | No shadow: a lift would promise a click that does nothing. |
| Hover | No change; extra detail comes from a tooltip. |
| Focus | None: a tab stop with nothing to do is noise. |

### Feedback

None, because there is no input. Text and glyphs reach 4.5:1 or better on their fill. The tile edge against the page is 1.3:1 to 1.5:1, fine because the name beside it is the cue (WCAG 1.4.11 applies only when a shape is the sole cue).

## App versus spec

- The app's `.act-av.bank` is a bare glyph; it is an Icon in the spec and is documented there.
- The app's `.act-av.you` shows a person glyph (`#7a7a7d` on `#e4e4e6`, about 3.4:1); the spec's person avatar shows initials on `--surface-background-gray-strong` (5.22:1).
- The app has two more person sizes, `.avatar` 28 px and `.rail-avatar` 26 px; the spec has 16, 22 and 28 px only.
- The app's tile fill is `#dcdcde` and the dark tile `#0e0e0e`; the spec uses zinc-300 (`#D4D4D8`) and zinc-1000 (`#09090B`).
- The app's `.sb-avatar` has a hover tooltip (`::after`); the spec leaves that to Tooltip.
- App CSS and SVGs use raw hex; Paper uses Tier 2 tokens.

## Gaps

- No static-white text token: initials on the dark tile use `--surface-icon-static-white-normal`.
- No radius token for a quarter-of-the-side corner, and no type tokens for 8 and 9.5 px.
- `emphasis` and the `icon` value (`ronin`) are invented; Blade's `color`, `src`, `alt` and `href` are not built.
- `kind`, `initials` and numeric `size` are deprecated props kept for the existing instances; remove them once the Components-page sheet uses the new props.
- The Components-page "States" sheet shows Person and Ronin with the new props; its bank row stays on the deprecated `kind="bank"` until Icon is documented.
