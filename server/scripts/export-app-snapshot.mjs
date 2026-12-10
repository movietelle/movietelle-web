import esbuild from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(here, "..");
const clientRoot = path.resolve(serverRoot, "..", "client");
const bundlePath = path.join(serverRoot, "dist/seed-bundle.mjs");
const outPath = path.join(serverRoot, "seed/data/app-snapshot.json");

await esbuild.build({
  entryPoints: [path.join(clientRoot, "services/mock/seed.ts")],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: bundlePath,
  alias: {
    "@/lib/dates": path.join(clientRoot, "lib/dates.ts"),
    "@/types/domain": path.join(clientRoot, "types/domain.ts"),
  },
});

const { createSeedData } = await import(bundlePath);
mkdirSync(path.dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(createSeedData()));
console.log(`Wrote ${outPath}`);
