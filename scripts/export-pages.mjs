import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import worker from "../dist/server/index.js";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputDir = path.join(projectRoot, "pages-dist");
const basePath = "/candaceos-demo";

await rm(outputDir, { recursive: true, force: true });
await mkdir(outputDir, { recursive: true });
await cp(path.join(projectRoot, "dist", "client"), outputDir, {
  recursive: true,
});

// vinext nests base-path assets under dist/client. GitHub Pages already mounts
// the branch at that base path, so publish those assets from the branch root.
const nestedBaseDir = path.join(outputDir, basePath.slice(1));
await cp(path.join(nestedBaseDir, "_next"), path.join(outputDir, "_next"), {
  recursive: true,
});
await rm(nestedBaseDir, { recursive: true, force: true });

const response = await worker.fetch(
  new Request(`https://kaashmonee.github.io${basePath}`),
);

if (!response.ok) {
  throw new Error(`Could not render hosted demo: HTTP ${response.status}`);
}

const html = await response.text();
await writeFile(path.join(outputDir, "index.html"), html);
await writeFile(path.join(outputDir, ".nojekyll"), "");

console.log(`Exported GitHub Pages artifact to ${outputDir}`);
