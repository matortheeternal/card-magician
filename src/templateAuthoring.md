# Template authoring

How to add a Magic card template that matches a printed card. Read this with
[AGENTS.md](../AGENTS.md), [testing.md](testing.md) and [ui.md](ui.md).

**Success is measured, not judged by eye.** A template is right when the positions of its
frame edges and text match scans of the printed cards. Every template keeps a
`.tests/geometry.json` listing those positions, and `canon.py compare` must pass on it.

## How a template is put together

- A **template** (`extensions/templates/magic/<Family>/<Name>/`) lists card parts and
  places them. It has no logic: `template.json`, `template.html`, `template.css`,
  `form.html`, `form.css`, `options.html`, `icon.webp` and `.tests/`.
- A **card part** (`extensions/cardparts/magic/<Family>/<Name>/`) owns fields, options,
  assets, default styles and rendering for one concept, such as the frame or the name.
- A **frame** is a strategy class. `card.frames` is an ordered list, and the first class
  whose static `matches(card)` returns true draws the card. Frames are composed from
  mixins with `CardFrame.with(...)`.

Good examples to read before starting:

| To learn | Read |
|---|---|
| A single-frame spotlight template | `Spotlight/Map` and `Spotlight/MapFrame` |
| A frame with its own geometry and trims | `M15/Class` and `M15/ClassFrame` |
| Extra layers, art sizes and underlays | `M15/Battle` and `M15/BattleFrame` |
| A frame variant inside an existing template | `M15/Frame/src/FNMPromoFrame.js` |

## Choose where the work belongs

| The treatment is | Build |
|---|---|
| A general frame used across many sets, with M15 geometry | A frame strategy in `M15/Frame` and a choice in its `frame` option |
| A look tied to one set or product | A `Spotlight/<Name>` template with a `Spotlight/<Name>Frame` card part, in the spotlight templates repository |
| The same look on a planeswalker, saga or other layout | A second template that reuses the frame card part |
| A small variation within one look, such as a motif | An option on that look's frame card part |
| A new card type or layout | A template in the frame's own family, with `autoMatch` |

Structural changes go into new templates. If a variant moves or resizes content, do not
add conditions to an existing template for it.

Spotlight templates do not declare `autoMatch` or `familyDefault`. People choose them
deliberately. The template `id` is saved in users' projects, so treat it as permanent.
Name it after the look (`Spotlight/WantedPoster`), not the set code.

## Order of work

Later steps depend on earlier ones, so finish each before the next:

1. **Study** the printed cards and choose which variants to support.
2. **Measure** the printed cards and write `.tests/geometry.json`. Do this before writing
   CSS: the file is the specification.
3. **Assets**: collect or build them, then check them.
4. **Frame**: draw it and pass the frame edges in the geometry file.
5. **Layout**: position the text and pass the rest.
6. **Combinations**: check blending, trims and options at full size.
7. **Tests**, icon and hand-off.

For a spotlight template, start with the tools in the spotlight templates repository. They
write the card part, the template, the test cards and the geometry file, so there is no
need to read other templates first:

```sh
tools/inventory.py <source folder> ... --out renders/inventory
tools/new_template.py WantedPoster --label "Wanted Poster" --description "..." \
    --prints otj/300 otj/301 otj/302 otj/310
```

## 1. Study

Collect at least six printings, and more when the treatment has more variants. Look for:

- each color, two-color gold, hybrid, colorless, artifact, land
- creature and noncreature, long and short rules text, flavor text
- legendary crown, enchantment or snow trim, vehicle
- transform and modal double-faced fronts and backs
- planeswalker and saga versions
- text color, fonts, rarity symbol position, security stamp, collector line

Support the variants that were printed. For a variant that was never printed but that a
user can easily create, such as a hybrid creature, make sure the result is sensible.
Do not invent decorative variants.

**Printed cards are the authority. Magic Set Editor and Card Conjurer are not.** Both are
useful for assets and first estimates, and both differ from print: MSE uses pure black
text, pads rules text more, and draws some stamps on solid black. When they disagree with
the scans, follow the scans.

## 2. Measure

Tools live in the spotlight templates repository, under `tools/`:

```sh
tools/canon.py fetch otp/12 otp/40 otp/61
tools/canon.py edges scans/otp-12.png --column 330-420
tools/canon.py edges scans/otp-12.png --row 700-900
node tools/render.mjs <card-magician checkout> magic/Spotlight/BreakingNews renders
tools/canon.py compare <template>/.tests/geometry.json renders --out renders/compare
```

All positions are in **export pixels**: a card is 750×1046, twice its CSS size.

A geometry file pairs renders with scans of the same card, and lists landmarks.
`M15/Main/.tests/geometry.json` is a working example:

```json
{
  "cards": [{ "render": "Thoughtseize", "scans": ["otp/22", "otp/12"] }],
  "landmarks": {
    "frame top": { "axis": "y", "band": [330, 420], "near": 31, "direction": "rise", "anchor": true },
    "name baseline": { "kind": "ink-bottom", "box": [60, 60, 88, 102], "contrast": 100 }
  }
}
```

`new_template.py` writes this file with every standard landmark. Edges it could not settle
are marked `"guess": true`, and it lists the edges that all scans share so you can choose.
Measure each guess, then remove the mark: `compare` fails while any is left.

- An **edge** landmark is the strongest light/dark step within `window` pixels of `near`,
  averaged over `band`. `rise` means dark to light.
- An **ink** landmark (`ink-top`, `ink-bottom`, `ink-left`, `ink-right`) is the extent of
  the text inside `box`. The box must not touch the bar's border, and
  `compare` fails when the ink reaches the measured side of the box.
  Do not add the right end of a line of text: it depends on the typeface, not on position.
- **Anchors** line the scan up with the render. Use at least three per axis, spread
  across the card.

Include landmarks for: all four frame edges; top and bottom of the name bar, art window,
type bar and text box; left and right of the art window and text box; cap top, baseline
and left edge of the name and type line; the left edge of the rules text; the
power/toughness box; top, bottom and right edge of the casting cost; top and bottom of the
security stamp; and every footer line, including the copyright line on a card with a
power/toughness box. What has no landmark is what ends up wrong.

Rules that earlier work learned the hard way:

- **Line scans up on frame edges. Never stretch the whole scan to our size.** Scans are
  cropped slightly differently, and stretching hides errors of 2 pixels or more.
- **Use two or more scans for each measurement.** One printing can sit 1.5 pixels off from
  every other. The tool says when scans disagree.
- **Measure our render with the same tool as the scan.** Never compare a measurement with
  a number read from CSS.
- **Measure where the art is quiet.** For dark frames, pick scans whose art contrasts with
  the edge, or the measurement finds the art instead.
- The test card must use the printed card's name, cost, type and text. Otherwise text
  landmarks mean nothing.

The tolerance is 2 export pixels (1 CSS pixel). Raise it for one landmark only, with the cause
beside it: `"tolerance": 3, "why": "The printed typeface is wider"`. `compare` fails without
the reason. Never raise it or move `near` to make a failing measurement pass.

After a change to a card part that several templates use, measure all of them again with
`tools/measure_all.sh <card-magician checkout>`. Recorded test images only show that a render
changed, not that it moved away from print.

**When a measurement is off, find the cause before moving anything.** If the text looks
low in its bar, the bar may be what is wrong. Compare edges first, then text: a wrong
asset fixed with CSS breaks again when the asset is corrected.

### Colors

Compare the pinline, side pieces, crown and power/toughness box of **every color** with
print. Asset packs are often brighter than the printed card, and white cards do not show it.

```sh
tools/colors.py renders/<card>.png dbl/64 dbl/70 dbl/75 --at 697-703,740-840
```

Take target colors from this tool, never from a scan itself. Most images of sets before
about 2023 are scans that shift colors: M15 blue is `0 119 180` and scans as about
`28 84 169`. The tool corrects for that. In an asset script, `tools/recolor.py` moves an
accent to its target and leaves grays and soft edges alone.

## 3. Assets

**Resolution.** Frames, crowns, masks and full-card textures are **750×1050**; battles and
other landscape frames are 1050×750. Magic Set Editor's 744×1039 images also count as HD; use
them at that size. Never upscale a smaller frame. If no HD source exists, stop and report
it. For cards printed since February 2024, HD frames can be built from official card images
with the `frame-blanks` project.

**Format.** WebP. Lossless for masks, small icons and pieces that overlap a frame, quality 95 for frames and textures.
Convert from the original PNG, never from another lossy file. The shared `PT` mixin
expects `.png` unless you override `getPtPath`.

**Folders and names.**

```
assets/frame/<variant>/{w,u,b,r,g,m,a,c}.webp    add wl, ul, ... for land versions
assets/element/crown/<variant>/...
assets/element/pt/<variant>/{w,u,b,r,g,m,a,c}.png
assets/mask/frame/<name>.webp
assets/mask/<variant>/blend_{multicolor,hybrid,artifact}.webp
```

**Building assets.** Use a script, not hand edits, so an asset can be rebuilt. Name the
source of each asset in the commit message.

**Fonts.** Beleren, MPlantin and Relay come from `M15/CardLayout`. Every other spotlight
font belongs in `Spotlight/SpotlightFonts`; add that card part to the template and use the
font by name. Never bundle a font in a frame or template. If a font is missing there,
report it.

### Look at the source before using it

Source packs do not match what their names suggest. Open every new asset at full size on a
bright magenta background and check for:

- **Baked-in features.** A saga banner, transform notch, face symbol circle, stamp notch or
  legendary crown drawn into the frame. It then appears on cards that should not have it,
  or twice when Card Magician also draws it.
- **Baked-in borders or textures** that the card already draws underneath.
- **The wrong variant.** Token "short" and "normal" mean different heights in Card Conjurer
  and Card Magician.
- **Flattened transparency.** Clear and textless frames must keep their alpha.
- **Cropped edges.** Bars that lose their rounded ends at the edge of the image.

### One folder, one geometry

All files in a color folder share the same masks, text positions and blends. They must have
the same size, outline and layout, and come from the same source.

- Replace a whole folder or none of it. Upgrading eight colors and leaving the land
  versions is what broke Split, Sagas and Classes.
- When you replace a folder, replace the masks and check the CSS that was tuned to it.
- Do not mix art from two packs in one folder: texture and shading differ visibly.

### See-through boxes

Print often shows art through the text box. Measure its tint and opacity on every print of a
color, in a strip without text: over the darkest art the color is `opacity × tint`, and over
the brightest it is that plus `(1 − opacity) × 255`.

### Masks

Only the red channel is read, so masks are greyscale and opaque.

- Shape masks: white keeps the image, black removes it.
- Blend masks: white keeps the base color, black shows the gold, grey or artifact image.

Rules:

- **Draw each mask from the HD frame it cuts**, or take the mask the frame's own pack
  provides. Do not upscale an old mask: its corners will not follow the new frame, which
  shows as grey or gold slivers along the pinlines.
- **Do not borrow another frame's masks or textures** because the layouts look alike.
  Classes borrowed from Sagas and showed the Saga banner as a hole in their trim, and the
  standard enchantment texture has type bar ends painted into it.
- **Join images along frame lines with a shaped mask**, never with a rectangular crop. A
  crop leaves a visible seam where the two shades meet.
- A cutout has edges about one pixel wide. Only a deliberate fade is soft.
- **Look at how print changes from one color to the other** on two-color cards. Many
  spotlights use a splatter, tear or brush edge instead of a fade. Card Conjurer packs often
  ship that edge as `rightHalf.png` or `maskRightHalf.png`. Turn its alpha into a mask that
  is white where the first color stays, and return its path from `colorSplitMaskUrl`. The
  frame, crown and stamp notch then use it. Override `crownColorSplitMaskUrl` or
  `stampBackingColorSplitMaskUrl` when those images have another size.
- Two layers that meet should share one mask, so no gap or double edge can appear.

### Check them

```sh
tools/check_assets.py <card part>
tools/check_mask_fit.py <mask> <frame> ...
```

`check_assets.py` finds mixed sizes, low resolution, outlines or layouts that differ within
a folder, missing colors and unusable masks. Resolve or explain every line in the hand-off.
Clear (`x`) frames are expected to have a different outline.

`check_mask_fit.py` slides a mask over a frame and reports whether it would fit better
somewhere else. It is a hint: look at the edges at full size to decide.

## 4. Frame

Extend `FrameModule` from `M15/Frame/main.js` and set `card.frames` in `init`. Compose the
frame class from the shared mixins the treatment needs, and override only what differs.
There is no shared spotlight base class: `CardFrame`, its mixins and `FrameModule` are the
base, and what remains differs for each look.

Points that commonly go wrong:

- `resolveAssetPath` points at the **M15 Frame** assets, even from a subclass in another
  folder. Add a resolver for your own folder, as `MapFrame` does, and override each folder
  getter you replace: `frameFolder`, `frameMaskFolder`, `frameBlendMaskFolder`,
  `trimMaskUrl`, `nyxFolder`, `crownFolder`, `ptFolder`.
- **Every path you do not override falls back to an M15 asset.** List the files each card
  type uses and confirm that each comes from the right folder.
- Every path pushed into a mask list must be a full resolved path to a file that exists.
  One missing image makes the entire frame disappear or turn black, sometimes only for one
  combination such as a legendary borderless miracle.
- `frameHasLandTemplates` is true by default. Override it to return false if there are no
  `wl`, `ul`, ... files.
- Use `coloredBlend` for colored images. It provides gold, hybrid, artifact and land
  blending, and users' custom colors.
- `bind` must watch every property the frame reads, including `rulesHTML` and values that
  come from the other face. Otherwise the preview goes stale after an edit.
- `artDimensions` sets the crop ratio for new art. It must match the art window in the CSS.
- `M15/Art` draws a 2px black border. Remove it with `border: none` when the frame overlaps
  the art, or it shows as a box inside the frame.

**Options.** Only offer options that visibly change this template. Return a filtered list
from `createOptions`, as `BattleFrameModule` does, and an empty list when there are none.
Resolve `auto` choices with `autoOption`. Labels go through `localize`, with a stable
namespace such as `module-spotlight-wanted-poster-frame`.

## 5. Layout

- The card is **375×523 CSS pixels**.
- **Use normal flow layout.** Stack boxes with flex, heights, padding and gaps, as the M15
  templates do. Only these may be absolutely positioned: the frame and its backgrounds, the
  power/toughness and loyalty boxes, the alias bar, watermarks, face symbols, and frameless
  or borderless art.
- Do not use negative margins or `translate` to correct a position. Fix the box that is the
  wrong size.
- Default styles belong in the card part's `style.css`. Template CSS holds only overrides
  for frame options and rules that involve several card parts. Extended card parts inherit
  their parent's styles.
- Reuse the M15 parts and scope overrides under the frame's class:
  `.frame-<id> .header`, `.frame-<id> module-container[module="Text"]`.
- Create a new card part only when the content or behavior differs, not for position,
  color or font.
- Use the shared variables where they exist, such as `--type-line-height`,
  `--type-line-left` and `--rarity-size`. Center text by default; it is centered in the bar
  on most printed cards.
- Do not add `position: absolute`, `scale` or `overflow` to the card root: exports read its
  size and transform.
- Keep `template.html` in step with `M15/Main`. When a new container is added to every
  template there, such as popout art, new templates need it too.

First estimates: Magic Set Editor's `style` file gives positions in card pixels, usually
744 wide, so multiply by 375 ÷ 744. Card Conjurer gives fractions of the card.

`form.html` and `options.html` list only fields the template uses. Start from the closest
existing template and keep its field order.

**What exports can draw.** Card images are painted by `cardToCanvas`, not by the browser, so a style can look right in
the editor and be missing from the saved card. It draws one `text-shadow` and no text stroke. To outline text and mana
symbols, put a chain of small `drop-shadow` filters on the part's container; pixel lengths add up along the chain. Judge
the result from `tools/check.sh` renders, never from the editor alone.

## 6. Combinations

```sh
tools/sheet.py templates/Spotlight/WantedPoster renders --out renders/sheets
```

This puts every render beside its print, and writes close-ups of the cost, corners,
two-color edge, stamp, footer and power/toughness box at three times export size. Look at
every close-up before hand-off. Most of what earlier threads missed is visible there.

Most masking mistakes only show on particular cards. Render each of these at full size and
look at the **whole edge** of every bar, not only at the measured positions:

| Card | Look for |
|---|---|
| Two-color gold | Slivers of gold or grey beside colored pinlines; bars and text box in the right color |
| Hybrid | A clean transition; correct color order; bars and power/toughness box in the color print uses, which can be artifact grey or land beige |
| Longest casting cost printed | Symbols clear of the name or masthead |
| Artifact and colored artifact | Grey only where print has it |
| Land, and land with a color | Land files used; no jump in size or texture |
| Enchantment, snow or vehicle, if trims are offered | Shapes from another frame in the trim; doubled lines |
| Legendary with each art size | The crown joins the frame; the frame is still there |
| Front and back of a double-faced card | Notch and face symbol on the correct side, only when needed |
| With and without a stamp, power/toughness and a crown together | Overlaps and doubled borders |
| A custom color | Same outline as the built-in colors |
| The longest printed text | Text stays clear of the stamp, power/toughness and frame |

`render.mjs` prints `PROBLEM` and fails when any image is missing. A run with problems does
not count, even if the picture looks right.

Clear Card Magician's image cache before concluding that a mask change worked or failed.
`render.mjs` always starts with an empty one.

## Manifests

- New extensions start at version `1.0.0` with
  `"compatibility": { "cardMagician": ">=1.3.0" }`.
- `module.json` lists the card parts it imports from under `dependencies`.
- Do not change the version of an existing extension. Versions are bumped together when
  a batch of work is finished.
- File names that differ only in upper and lower case are not allowed.

## Magic Set Editor import

Importers live in Card Magician, in `src/domain/import/mse/cardImporters/`:

1. Extend `M15AlteredImporter`, or the closest existing importer.
2. Set `expectedStylesheet` to the style's folder name without `magic-` and `.mse-style`,
   and `expectedVersion` to the version in its `style` file.
3. Map the style's options that Card Magician supports. List the others in the hand-off.
4. Register it in `cardImporterRegistry.js` above `M15FallbackImporter`.
5. Cover the mapping in `importStyling.tests.js`.

Templates that are not bundled with Card Magician cannot use this yet. Record the style
name, version and option mapping in the hand-off instead.

## Tests

Each template has a `.tests` project with real cards. In the spotlight repository,
`tools/test_cards.py <template folder> <set>/<number> ...` writes them from printed cards,
restores most older wording and lists the words it could not read on the scan. Elsewhere,
copy `Tests.cmproj` and one card from the closest template. Every card needs a fixed `collectorNumber` and should use the
template's current `id`. Use a printed card wherever one exists, with the wording and
italics on the scan. Current rules text often differs, and then wraps differently.

Include one card for each code path. If the template has colored artwork, also include one
card for each color, a creature where possible, so that its colors can be compared. A typical spotlight template needs:

- a monocolored creature with rules text and flavor text
- a noncreature spell with long rules text
- a gold card, a hybrid card and an artifact
- a land, if lands were printed or land files exist
- a legendary card, if there is a crown
- each face of a double-faced card, if supported
- one card for each option value the template adds

```sh
npm run test:templates -- --template=magic/Spotlight/WantedPoster --record
npm run test:templates
npm run lint
npm test
```

**A passing template test is not proof that a template looks right.** Baselines are only
188×262 pixels, and they record whatever was drawn. Pass `canon.py compare` first, then
record.

Never re-record another template's baseline to make a test pass. A changed baseline
elsewhere means a shared part changed. Find out why and report it.

## Finished means

- Every printed variant found in the study is supported or listed as left out.
- `canon.py compare` passes for the template's geometry file, with at least two scans for
  each card where two printings exist.
- `colors.py` was run for every color, and each remaining difference is explained.
- `check_assets.py` reports nothing unexplained.
- `render.mjs` finishes without problems for every test card.
- Every combination in the table above that applies was inspected at full size.
- Every option offered has a visible effect.
- The template has an `icon.webp` of 92×128, scaled down from a representative render.
- Lint, unit tests and the full template suite pass, with no other baseline changed.
