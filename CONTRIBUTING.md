# Contributing to Breaking Bread

The team uses forks and pull requests. Your fork is your editable copy. The owner reviews changes before merging them into `SK1183422-SK/Breakingbread-`.

## Make a change

1. [Fork the repository](https://github.com/SK1183422-SK/Breakingbread-/fork) using your GitHub account.
2. Clone your fork. Replace `YOUR-USERNAME` with your GitHub username.

   ```sh
   git clone https://github.com/YOUR-USERNAME/Breakingbread-.git
   cd Breakingbread-
   git remote add upstream https://github.com/SK1183422-SK/Breakingbread-.git
   git fetch upstream
   git switch -c content/italian-menu upstream/main
   pnpm install --frozen-lockfile
   pnpm dev
   ```

3. Open [the local preview](http://127.0.0.1:8000/) and make a focused change. Use a descriptive branch name for each task.
4. In a second terminal, build and inspect the changes. This example updates the Italian menu.

   ```sh
   pnpm build
   git status --short
   git diff
   git add pizza-pasta/index.html
   git diff --cached --check
   git commit -m "Update the Italian café menu"
   git push -u origin content/italian-menu
   ```

5. Open **Compare & pull request** on your fork. Select `SK1183422-SK/Breakingbread-` and `main` as the base. Describe the change, attach relevant screenshots and check the build result. Push follow-up commits to the same branch.

For your next task, run `git fetch upstream` and create a fresh branch from `upstream/main`. To inspect the 3D café version separately, run `git fetch upstream --tags` and `git switch -c explore/3d-cafes review-3d`.

## Edit content

**Menus** — Find the relevant `data-category` in the café HTML. Each dish is one row inside its definition list.

```html
<div><dt>Margherita</dt><dd>Tomato, fior di latte, fresh basil and olive oil.</dd></div>
```

Copy a row to add a dish. Keep the filter button’s `data-filter` value identical to the category name. When adding a category, check the menu photograph and alternative text rules in [table-scenes.js](components/table-scenes.js).

**Reviews** — Change the preview quotes in [animated-testimonials.tsx](components/ui/animated-testimonials.tsx) and keep the first HTML fallback in [index.html](index.html) consistent. Keep the preview label until the owner approves the quote and attribution. Keep client correspondence and permission records private.

**Navigation** — Update the shared Dock in [render-dock.mjs](scripts/render-dock.mjs), run `pnpm build` and include the resulting HTML changes. Keep the relative paths usable when a reviewer opens the extracted ZIP.

**Media** — Keep each café film with its matching poster under `assets/film/`. Update the relevant HTML paths, duration and [source record](assets/cafe-films-LICENSE.txt). Check mobile crops and accessible labels.

## Review the result

- Open each affected page on a phone-width screen and a desktop. Test the header, Dock and keyboard focus.
- For a café change, check chapter selection, video scrubbing, the product inspector, category filters and counter actions.
- For a Studio change, check bread rotation and separation, both café links, the scrolling reviews and the brief download.
- Test changed motion with reduced motion enabled. Check the console for broken paths or errors.
- Run `pnpm build` and `python scripts/package-site.py`. Extract the ZIP and follow a café link from the homepage.

## Repository boundaries

Commit source files, media used by the site, notices and the pnpm lockfile. The generated browser bundles and exports rebuild locally. The two independent reference checkouts are excluded from Git. The [glass effect](https://github.com/dashersw/liquid-glass-js/tree/78cb6ccb0b9987bb60a88b14ccbd13a9e6e8ab2a) is adapted locally and [React Three Fiber](https://github.com/pmndrs/react-three-fiber/tree/d23a8b4b6415ba8df3516a37d379c076c5343e28) is installed through pnpm.

This is a public repository. Keep credentials, local configuration, downloaded project briefs and personal data outside commits and screenshots.
