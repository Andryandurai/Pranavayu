import { build } from "esbuild";
import { copyFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const source = fileURLToPath(new URL("./scene.js", import.meta.url));
const target = fileURLToPath(new URL("../../apps/vayusim/static/vayusim/vendor/", import.meta.url));
await mkdir(target, { recursive: true });
await build({
  entryPoints: [source], outfile: target + "/volume3d.js", bundle: true,
  format: "iife", target: "es2022", minify: true, legalComments: "linked",
  // Preserve shader strings while avoiding upstream GLSL whitespace in Git diffs.
  supported: { "template-literal": false },
  banner: { js: "/* VayuSim 3D: Three.js 0.186.1; MIT license in three-LICENSE.txt. Source: frontend/vayusim3d/scene.js. */" },
});
await copyFile(new URL("./node_modules/three/LICENSE", import.meta.url), target + "/three-LICENSE.txt");
console.log("Built local VayuSim 3D bundle (Three.js 0.186.1); no runtime CDN dependency.");
