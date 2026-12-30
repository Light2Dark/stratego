# Art direction · The campaign atlas

**Approved starting point.** Use the battlefield below as the visual reference for the first playable version. Preserve the engraved portraits, lacquered medallions, compass backs, and warm paper map. Use one shared piece set for both armies. Custom skins are out of scope.

![Battlefield with a selected blue Captain between two lakes and hidden red pieces above](battlefield.png)

The mockup shows the intended density and relative scale. At 728 px wide, the board occupies 94% of the width and each counter fills 89% of its square. Treat those proportions as a starting point. The shorelines, frame, and player information are still open for refinement.

## Battlefield surroundings

Use **Midnight Atlas** by default. Players can also choose **Living Landscape** or **Modern War Room** in Game settings. The [three backgrounds](../../ui/src/art/scenes/) are original OpenAI image generation studies exported as 1672 × 941 WebP files. Keep their lighting and detail outside the playing surface.

Preserve the parchment and counters across scenes. Use a slim navy frame, translucent dark panels, and white sans-serif labels. The original mockup above remains the reference for the playing surface only. Check text contrast against the bright landscape and the desk highlights, especially on narrow screens.

## Material and portrait study

![Study of three portraits, a bomb, a flag, and a concealed counter on map paper](campaign-atlas.png)

## What the player sees

The map lies flat above the environment. Give the pieces the richest color and the paper the largest quiet area.

At a glance, the player should see **whose piece it is, what rank is visible, and where it can go**. When a detail competes with any of those answers, remove the detail first.

## Visual vocabulary

| Element | Direction | Failure to watch for |
| --- | --- | --- |
| Portraits | Opaque gouache, broad planes of light and shadow, ink hatching confined to shadows. Light from upper left. | Fine facial detail turns to noise at board size. |
| Army | Cobalt and oxblood lacquer around a neutral portrait. Try a continuous blue rim and paired cuts in the red rim. | Ownership disappears in grayscale or when a badge covers the rim. |
| Map | Warm buff paper, faint ink grid, muted blue water with a dark shoreline. Keep stains at the edges. | Decorative contours suggest legal routes or impassable squares. |
| Case | A slim navy frame with a fine champagne edge and a soft shadow. | Multiple nested metal frames shrink the playing area. |
| Type | Flared engraved capitals (Forum) for short headings. Open, sturdy numerals and sentence case (IBM Plex Sans Condensed) for ranks, counts, and instructions. | A decorative face makes 1, 7, and 10 hard to distinguish. |

Start color studies with the [existing palette](../../ui/src/styles/tokens.css). Use parchment `#d9c7a1`, dark ink `#1e160e`, brass `#d4b06a`, blue `#1e3f78`, and red `#a81e1e` as anchors. Adjust the whole set against the map before changing shared tokens.

## Piece studies

Design each character around one shape that survives reduction. Keep the eyes close to the horizontal centerline. Leave space at the upper left for a two-character badge. Reserve the upper right for movement and the lower left for notes.

| Study | Recognizable shape | What it tests |
| --- | --- | --- |
| Marshal | Wide bicorne with ivory trim | Can the widest hat coexist with a 10 badge? |
| Scout | Short peaked cap and ochre scarf | Can repeated copies stay legible in a packed row? |
| Spy | Swept brim and raised collar | Does the silhouette differ enough from the Marshal? |
| Bomb | Iron sphere with a thick curved fuse | Can the fuse survive against the rim? |
| Flag | Forked cloth on a diagonal staff | Does the flag read without relying on army color? |
| Concealed | One embossed compass rose per army | Do all hidden ranks look identical under the same public state? |

The study illustrates materials and composition. Its painted grid, shadows, and rings belong to the illustration. Build the playable version in layers.

## How to prepare the first playable sample

1. Paint a single neutral face per rank on a square canvas. Start at 1024 × 1024. Check a circular crop before refining the edges.
2. Keep the portrait separate from the army rim, contact shadow, badge, and recall marks. Reuse the same portrait in setup, play, and combat.
3. Let [PieceToken](../../ui/src/components/PieceToken.tsx) compose these layers. Use [rankLabel](../../ui/src/ranks.ts) for both numbering schemes. Keep text out of the artwork.
4. Resolve visibility in [BoardView](../../ui/src/components/BoardView.tsx). When the face is hidden, use the same reverse asset for every rank in that army. Check accessible names and transitions for accidental reveals.
5. Draw the grid and lake boundaries from board geometry. Keep the paper texture independent of cell coordinates. Use the full square as the hit target.
6. Record the source, creation method, and export dimensions beside each new artwork batch. Keep study sheets out of the runtime bundle.

## Review at playing size

- Compare 28, 40, and 64 CSS pixel counters on the map at actual size. Include a packed four-row formation, both armies, and a grayscale pass.
- Show Marshal and Spy together with both label schemes. Check that the badge, note, and movement marks can coexist.
- Check an empty legal destination, an attack, keyboard focus, and the last move together. Try a dot, corner brackets, an outer outline, and a faint trail respectively.
- Stage a combat reveal over the contested square. Keep the result understandable with motion disabled. Restore concealment according to the active recall settings.
- Review the smallest failing crop before commissioning more portraits. If two ranks merge, change the silhouette before adding detail.

## Reference assets

The [battlefield](battlefield.png) is a 728 × 781 browser rendering. It combines the following OpenAI image generation studies with an HTML grid, SVG lakes, and live rank labels.

- The [concept plate](campaign-atlas.png) is 1536 × 1024. Its lower-right counter supplies the red reverse.
- The [blue army](blue-army.png) is 1448 × 1086. Read the four columns from left to right, starting with Marshal and ending with Spy, Bomb, and Flag in [setup order](../../ui/src/ranks.ts).
- The [paper texture](parchment.png) is 1254 × 1254. It covers the whole board.

The gameplay recordings informed the interaction goals. No frames were used as artwork. Keep [agent guidance](../../ui/AGENTS.md) aligned with this document.

## Playable assets

The [runtime artwork](../../ui/src/art/atlas/) uses 192 × 192 WebP portraits cropped from the blue army study. Each 286 px square crop is centered on the face inside the lacquer ring. The column centers are 183, 543, 903, and 1264 px. The row centers are 185, 544, and 902 px. [The portrait map](../../ui/src/art/portraits.ts) associates each file with an engine rank independently of the displayed label.

The board uses a 1200 × 1200 WebP export of the paper study and a 384 × 384 transparent WebP lake generated with OpenAI image generation. The compass reverse is an original SVG. CSS supplies the lacquer, brass edges, and paired gold marks on the red rim.
