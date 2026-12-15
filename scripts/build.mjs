// Build: content/site.json + src/ -> dist/ (static site, ready for GitHub Pages).
//   npm run build          one build
//   npm run dev            rebuild on every change (pair with `npm run serve`)
import { build } from "esbuild";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync, watch } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const content = join(root, process.env.CONTENT_DIR || "content");
const out = join(root, "dist");
const targets = ["chrome110", "edge110", "firefox115", "safari16"];

async function once() {
  const t0 = Date.now();
  const data = JSON.parse(await readFile(join(content, "site.json"), "utf8"));
  // Fresh import each time so --watch picks up template edits.
  const { render } = await import(`${pathToFileURL(join(root, "scripts/render.mjs")).href}?t=${t0}`);

  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await writeFile(join(out, "index.html"), render(data));

  await build({
    entryPoints: [join(root, "src/main.js")], outdir: join(out, "js"), bundle: true, splitting: true,
    format: "esm", minify: true, target: targets, legalComments: "linked", logLevel: "warning",
  });
  await build({
    entryPoints: [join(root, "src/styles.css")], outfile: join(out, "styles.css"), bundle: true,
    minify: true, target: targets, logLevel: "warning",
  });

  if (existsSync(join(content, "assets"))) await cp(join(content, "assets"), join(out, "assets"), { recursive: true });
  if (existsSync(join(content, "static"))) await cp(join(content, "static"), out, { recursive: true });
  await writeFile(join(out, ".nojekyll"), "");
  console.log(`built dist/ in ${Date.now() - t0} ms`);
}

await once();
if (process.argv.includes("--watch")) {
  let timer;
  const again = () => { clearTimeout(timer); timer = setTimeout(() => once().catch((e) => console.error(e.message)), 120); };
  for (const dir of ["src", "scripts", content]) watch(join(dir.startsWith(root) ? dir : join(root, dir)), { recursive: true }, again);
  console.log("watching src/, scripts/ and content/ ...");
}
