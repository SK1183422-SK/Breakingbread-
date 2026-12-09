import "./render-dock.mjs";
import { build } from "esbuild";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

// A classic bundle also runs when the owner opens the homepage from disk.
for (const [name, source] of [
  ["pill-nav", "pill-nav.tsx"],
  ["home-effects", "home-effects.tsx"],
  ["kitchen-story", "kitchen-story.jsx"],
  ["kitchen-controls", "kitchen-controls.js"],
  ["cafe-film", "cafe-film.js"],
  ["pizza-pasta", "pizza-pasta.js"]
]) {
  const result = await build({
    entryPoints: ["components/" + source],
    outfile: "assets/" + name + ".js",
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "es2022",
    jsx: "automatic",
    minify: true,
    metafile: true,
    legalComments: "eof",
    define: { "process.env.NODE_ENV": '"production"' },
    loader: { ".webp": "dataurl", ".png": "dataurl" }
  });

  // Carry the actual bundled packages' notices into the offline distribution.
  const notices = new Map();
  for (const input of Object.keys(result.metafile.inputs)) {
    if (!input.startsWith("node_modules/")) continue;
    let folder = dirname(input);
    while (folder !== dirname(folder)) {
      const license = ["LICENSE", "LICENSE.md", "LICENSE.txt", "LICENSE-MIT"].map(name => join(folder, name)).find(existsSync);
      const manifest = join(folder, "package.json");
      if (license && existsSync(manifest)) {
        const {name, version} = JSON.parse(readFileSync(manifest, "utf8"));
        notices.set(name + " " + version, readFileSync(license, "utf8"));
        break;
      }
      folder = dirname(folder);
    }
  }
  writeFileSync("assets/" + name + "-LICENSE.txt", [...notices].sort(([a], [b]) => a.localeCompare(b)).map(([name, license]) => name + "\n\n" + license).join("\n\n"));
}

// Embed just the photographic textures in the 3D bundle so they also upload
// to the GPU when someone opens the presentation from a local file URL.
await build({
  entryPoints: ["components/table-scenes.js"],
  outfile: "assets/table-scenes.js",
  bundle: true,
  format: "iife",
  target: "es2022",
  minify: true,
  loader: { ".webp": "dataurl", ".png": "dataurl" }
});

for(const site of ["studio","pizza","coffee"]){
  await build({entryPoints:["components/kitchen-models.js"],outfile:"assets/models-"+site+".js",
    bundle:true,format:"iife",platform:"browser",target:"es2022",minify:true,
    loader:{".webp":"dataurl"},define:{KITCHEN_SITE:JSON.stringify(site)}});
}
