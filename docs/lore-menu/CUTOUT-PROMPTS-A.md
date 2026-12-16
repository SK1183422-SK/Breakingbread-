# Coffee product cutout prompts — set A

Created 2026-12-16 for the local Dessert & Coffee review mockup.

Mode: built-in `image_gen.imagegen`, one edit call per asset, using the source JPEG as `referenced_image_paths` and `transparent_background: true`. No CLI/API fallback. Original JPEGs remain unchanged.

These are AI background extractions derived from the existing real photographs. Ganache Latte includes a minimal completion of its cropped glass base, authorized by the parent task for this illustrative mockup. No recipe or topping additions were requested.

Validation: visually inspected all source photographs and rendered outputs; all outputs are RGBA PNGs with zero-alpha surrounding regions and near-opaque drink interiors. The Blue Pea output contains colored RGB values in some fully transparent pixels; these have alpha 0 and do not form a displayed backdrop. Minor low-alpha edge pixels are present from extraction.

## Cold Brew

- Source: `D:/breakingbread/mockup/dessert-coffee/assets/coffee-products/cold-brew.jpg`
- Workspace output: `D:/breakingbread/mockup/dessert-coffee/assets/coffee-products/cold-brew-cutout.png`
- Built-in output provenance: `generated_images/01a27fa2-802b-73c3-ae9c-799cff9e23cd/exec-93063ca7-8870-4cec-8e9a-d22a957df662.png`
- Mode: built-in edit / background-extraction; transparent alpha requested.

Final prompt:

```text
Use case: background-extraction.
Asset type: transparent real drink photograph for a café website mockup hero.
Input image: the supplied cold-brew.jpg is the edit target.
Primary request: extract only the complete short ridged clear glass tumbler with its existing dark iced coffee, ice, foam ring, and realistic glass reflections. Remove the brick wall, tabletop, planter and cactus, leaves, and the protruding metal spoon.
Composition/framing: same upright glass and original viewpoint, centered with transparent breathing room around every side; the whole rim and bottom must be visible.
Style/medium: preserve the source photograph's real photographic appearance, exact vessel silhouette, drink color, ice, and foam.
Scene/backdrop: genuinely transparent alpha, not a colored or checkerboard background. At most a very subtle contact shadow, no surface.
Constraints: change only background extraction, external prop removal, and framing; no new toppings, garnish, straws, logos, text, extra objects, or redesigned vessel or drink.
```

## Blue Pea Latte

- Source: `D:/breakingbread/mockup/dessert-coffee/assets/coffee-products/blue-pea-latte.jpg`
- Workspace output: `D:/breakingbread/mockup/dessert-coffee/assets/coffee-products/blue-pea-latte-cutout.png`
- Built-in output provenance: `generated_images/01a27fa2-802b-73c3-ae9c-799cff9e23cd/exec-122431cb-8c65-4e6e-bf35-8c4cb3ea0dda.png`
- Mode: built-in edit / background-extraction; transparent alpha requested.

Final prompt:

```text
Use case: background-extraction.
Asset type: transparent real drink photograph for a café website mockup hero.
Input image: the supplied blue-pea-latte.jpg is the edit target.
Primary request: extract only the complete tall clear cut-crystal-pattern glass containing the existing layered blue iced drink, creamy pale middle, amber-brown bottom, and visible ice. Remove the tabletop, plants, wall, and all surrounding environment.
Composition/framing: preserve the same upright glass and original viewpoint, centered with transparent breathing room on every side; whole rim and bottom visible.
Style/medium: preserve real photographic appearance, vessel silhouette and etched geometric glass texture, exact blue/cream/amber layer colors and the source ice.
Scene/backdrop: genuinely transparent alpha, not a colored or checkerboard background. At most a very subtle contact shadow, no surface.
Constraints: change only extraction and framing; no new toppings, garnish, straw, logos, text, extra objects, or redesigned vessel or drink.
```

## Ganache Latte

- Source: `D:/breakingbread/mockup/dessert-coffee/assets/coffee-products/ganache-latte.jpg`
- Workspace output: `D:/breakingbread/mockup/dessert-coffee/assets/coffee-products/ganache-latte-cutout.png`
- Built-in output provenance: `generated_images/01a27fa2-802b-73c3-ae9c-799cff9e23cd/exec-856f7cc5-20e6-4d56-9c02-1045259b6081.png`
- Mode: built-in edit / background-extraction; transparent alpha requested.

Final prompt:

```text
Use case: background-extraction.
Asset type: transparent real drink photograph for a café website illustrative mockup hero.
Input image: the supplied ganache-latte.jpg is the edit target.
Primary request: isolate the tall straight clear glass containing the existing brown ganache coffee drink, thick white foam, original chocolate crosshatch drizzle on top, and original chocolate drips down the glass. Remove the entire surrounding dark environment and surface.
Composition/framing: preserve upright vessel and original viewpoint, center it with transparent breathing room on all sides. The source crops the very bottom of the glass; minimally complete only the missing plain glass base so the whole vessel is visible, following the existing silhouette and reflections. Preserve every visible source part of the glass, drink, foam, and chocolate drizzle.
Style/medium: preserve real photographic appearance, original proportions, brown drink, thick white foam, and authentic glass reflections.
Scene/backdrop: genuinely transparent alpha with clean close edges, not a colored, blurred, halo, or checkerboard background; no shadow or surrounding glow.
Constraints: change only extraction, framing, and minimal missing base completion. No recipe changes, new toppings, garnish, straws, logos, text, extra objects, or redesigned drink.
```
