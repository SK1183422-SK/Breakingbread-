# Coffee cutout prompts — set B

Created: 2026-12-16.

Production images are saved under `assets/lore-menu/coffee-products/`. Input paths below identify the original local review photos; see [source credits](../../assets/lore-menu/photo-credits.txt) for their attribution.
Mode: built-in `image_gen` edit, taxonomy `background-extraction`. One built-in call per asset, `transparent_background: true`, with the local source supplied through `referenced_image_paths`. Inputs were inspected with `view_image` before editing. No CLI/API fallback or post-generation bitmap editing was used. Selected PNGs were copied into this directory without modifying generated alpha.

These are AI-assisted background extractions of real representative stock photographs, not official Lore product photos. Original JPEGs remain unchanged. See `COFFEE-PHOTO-CREDITS.txt` for stock sources and license details. No new ingredient or recipe claim is established by these cutouts.

## Cappuccino

Source: `../latte.jpg`

Saved output: `assets/lore-menu/coffee-products/cappuccino-cutout.png`

Built-in output provenance: `generated_images/01a27fa2-a036-7200-a833-6751a02e85c7/exec-abffd589-bb3e-4ff2-aa15-fdd53cdfd5c4.png`

Review: Original blue ceramic cup, handle and latte art retained. A soft semitransparent halo remains outside the cup; review it on the final dark background.

Final prompt:

```text
Use case: background-extraction
Asset type: transparent photographic drink cutout for a local coffee website mockup.
Input image: the attached/local latte.jpg is the edit target.
Primary request: remove only the entire background and yellow table, leaving the original blue ceramic cappuccino cup with its full right-side handle, white inner rim, coffee foam and existing latte art. Preserve the original cup silhouette, camera angle, drink level, blue ceramic color, photographic texture and natural lighting. Keep the empty opening through the handle transparent. Center the whole cup with a little breathing room on all sides. Output a genuine transparent background and alpha channel.
Constraints: precise background extraction only; do not restyle or invent a new cup, do not change the original coffee, do not add toppings, garnish, text, logos, watermarks, plates, table, cast shadow or backdrop. Keep its real photographic appearance.
```

## Blue Fizz

Source: `blue-fizz.jpg`

Saved output: `assets/lore-menu/coffee-products/blue-fizz-cutout.png`

Built-in output provenance: `generated_images/01a27fa2-a036-7200-a833-6751a02e85c7/exec-a207dc45-2fc9-4549-b159-804ef0e60db4.png`

Review: Full glass mug, handle, lemon and cyan straw retained. Clean transparent extraction; fine edge fringes are visible when magnified.

Final prompt:

```text
Use case: background-extraction
Asset type: transparent photographic drink cutout for a local coffee website mockup.
Input image: blue-fizz.jpg is the edit target.
Primary request: precisely extract the original full blue drink in its clear mason-jar mug including its full right handle, lemon slice at left and cyan drinking straw. Remove only the complete background and table outside the subject. Keep the opening through the handle genuinely transparent. Preserve the exact original glass shape, proportions, rim, embossed glass detail, blue drink level and color, lemon shape, straw, camera viewpoint, photographic texture and natural reflections. Center the whole vessel and garnishes, leaving a little transparent breathing room on all sides. Output a genuine transparent background with alpha; no halo or artificial glow.
Constraints: background removal only. Do not redesign or restyle the drink. Do not add bubbles, ice, toppings, garnish, text, logos, watermark, table, cast shadow, ground plane or colored backdrop. Keep its real photographic appearance.
```

## Iced Latte

Source: `iced-latte.jpg`

Saved output: `assets/lore-menu/coffee-products/iced-latte-cutout.png`

Built-in output provenance: `generated_images/01a27fa2-a036-7200-a833-6751a02e85c7/exec-5eca3175-9cf4-4236-96ad-82a4ff3a68d5.png`

Review: Tall ribbed glass, foam and coffee/milk layers retained. A soft semitransparent halo remains outside the glass; review it on the final dark background.

Final prompt:

```text
Use case: background-extraction
Asset type: transparent photographic drink cutout for a local coffee website mockup.
Input image: iced-latte.jpg is the edit target.
Primary request: precisely extract only the original whole tall ribbed clear glass of iced latte from its background. Remove the complete cafe/table background outside the vessel. Preserve the full original cylindrical glass shape including the rim and thick clear bottom, coffee and milk layers, original foam surface, visible ice, camera viewpoint, proportions, photographic texture and natural glass reflections. Center the full glass with a little transparent breathing room on all sides. Output a genuine transparent background with alpha; no halo or artificial glow.
Constraints: background removal only. Preserve the real photograph and original drink appearance. Do not restyle or invent a new vessel. Do not add ice, toppings, garnish, straws, handles, text, logos, watermarks, table, cast shadow, ground plane or colored backdrop.
```
