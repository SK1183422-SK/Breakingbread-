# Breaking Bread · 3D review

This snapshot uses interactive Three.js scenes for the Studio and both cafés. The [review website](https://breaking-bread-review.aditya-a0c.workers.dev/) demonstrates the three experiences. The [main branch](https://github.com/SK1183422-SK/Breakingbread-/tree/main) contains the film-led café pages and the team guide.

Use Node.js 24 and pnpm 11.25.0. From the repository root, run the following commands and open [localhost on port 8000](http://127.0.0.1:8000/).

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Run `pnpm build` after changing components or styles. With Python 3 installed, run `python scripts/package-site.py` after the build to create the offline ZIP.
