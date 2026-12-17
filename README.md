# Breaking Bread

[![Build and package](https://github.com/SK1183422-SK/Breakingbread-/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/SK1183422-SK/Breakingbread-/actions/workflows/build.yml)

A hospitality consultancy and two cafés share one website. Guests can explore an interactive bread table, watch dishes being made, filter menus and download a project brief. The cafés take orders at the counter. The planner creates a text file on the visitor’s device.

Visit the live [Breaking Bread studio](https://breaking-bread.aditya-a0c.workers.dev/), [Lore coffee and dessert bar](https://breaking-bread.aditya-a0c.workers.dev/lore/), or [Ember pizza and pasta café](https://breaking-bread.aditya-a0c.workers.dev/ember/). Cloudflare uses the permanent redirects in [_redirects](_redirects) for bookmarks to the former café addresses.

| [Studio](index.html) | [Ember](ember/index.html) | [Lore](lore/index.html) |
| --- | --- | --- |
| ![Sourdough on the Studio worktable](docs/previews/studio.jpg) | ![Fettuccine against terracotta](docs/previews/pizza-pasta.jpg) | ![Espresso pouring into a glass](docs/previews/dessert-coffee.jpg) |
| Consultancy, services and sample testimonials | Pasta film, pizza layers and oven | Espresso film, tiramisu layers and coffee counter |

**Which version should I edit?** Start from `main` for the film-led cafés shown above. The [Cloudflare review site](https://breaking-bread-review.aditya-a0c.workers.dev/) uses the interactive 3D café chapters preserved in [`review-3d`](https://github.com/SK1183422-SK/Breakingbread-/tree/review-3d). Both versions include the Studio, animated pill navigation, glass Dock and scrolling testimonial section.

## Run locally

Use Node.js 24, Git and pnpm 11.25.0. To install the pinned package manager with npm, run `npm install --global pnpm@11.25.0`.

```sh
git clone https://github.com/SK1183422-SK/Breakingbread-.git
cd Breakingbread-
pnpm install --frozen-lockfile
pnpm dev
```

Open [Studio](http://127.0.0.1:8000/), [Ember](http://127.0.0.1:8000/ember/) or [Lore](http://127.0.0.1:8000/lore/). All site assets are local. The frontend runs without a Cloudflare account or API credentials.

`pnpm dev` builds once and starts a local server. Refresh after editing HTML or a handwritten stylesheet. For changes in `components/`, `styles/` or the Dock generator, run `pnpm build` in a second terminal and refresh. Press **Ctrl+C** to stop the server.

## Where to make changes

| Task | Source |
| --- | --- |
| Change the Studio copy, services or planner fields | [index.html](index.html) and [planner behavior](components/table-scenes.js) |
| Add a dish, update a description or change a category | [Italian menu](ember/index.html) or [coffee menu](lore/index.html), inside `id="menu"` |
| Edit quotes or the illustrated scrolling sentence | [animated-testimonials.tsx](components/ui/animated-testimonials.tsx) and [effects.css](styles/effects.css) |
| Change navigation | [Top pills](components/pill-nav.tsx), [Dock markup](scripts/render-dock.mjs) and [Dock interactions](components/kitchen-controls.js) |
| Adjust the loaf, lighting or camera | [Loaf geometry](components/studio-loaf.js) and [scene renderer](components/kitchen-story.jsx) |
| Edit café playback, layers or counter actions | [Film controls](components/cafe-film.js), [food inspector](components/food-study.jsx) and [counter](components/counter-scene.js) |
| Update fonts, colour or responsive styling | [Editorial CSS](assets/editorial.css), [film CSS](assets/cafe-film.css), [Studio and Dock CSS](assets/kitchen-story.css) and [pill CSS](assets/pill-nav.css) |

The website uses React 19, TypeScript, Three.js, React Three Fiber, GSAP ScrollTrigger and Framer Motion. Tailwind CSS and esbuild generate browser assets. Edit source files and commit the lockfile when dependencies change. The build refreshes the markup between the Dock comments in each HTML file.

## Check and share a build

| Command | Result |
| --- | --- |
| `pnpm build` | Type-checks TypeScript, builds styles, updates the Dock and bundles each browser entry point |
| `pnpm preview` | Serves an existing build at `127.0.0.1:8000` |
| `python scripts/package-site.py` | Packages the last build as `output/Breaking-Bread-Frontend.zip` using Python 3 |

For an offline review, extract the ZIP and open its top-level `index.html`. Keep both café folders next to it. On systems that provide `python3`, use that command in place of `python`.

GitHub Actions builds each pull request and each push to `main`. Download the **breaking-bread-offline** artifact from a successful [build run](https://github.com/SK1183422-SK/Breakingbread-/actions/workflows/build.yml) to review it without installing the development tools. Cloudflare publishing is a separate step.

## Team resources

- [Contributing and opening a pull request](CONTRIBUTING.md)
- [Technology brief for stakeholders](docs/Breaking-Bread-Technology-Brief.pdf)
- [Website design brief](BreakingBread-3D-build-prompt.md)
- [Proposed owner dashboard and publishing workflow](BACKEND-DESIGN.md) and [reference SQL schema](database/schema.sql)
- [Film sources and licences](assets/cafe-films-LICENSE.txt) and [liquid-glass attribution](assets/kitchen-glass-LICENSE.txt)

Menus and testimonials are design previews. Confirm approved copy, imagery, allergens and attribution before publication. The SQL schema describes future editorial tooling. The current pages read their content directly from this repository.
