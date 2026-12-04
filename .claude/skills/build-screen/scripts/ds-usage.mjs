#!/usr/bin/env node
/**
 * ds-usage: look up how to use a @itandsy/design-system component without reading whole docs.
 *
 * Source of truth is the design system Storybook component manifest (/manifests/components.json,
 * produced by Storybook `features.componentsManifest`). The file is over 1MB, so this script
 * caches it and prints only the fields an agent needs. If the manifest is not deployed or not
 * reachable, it falls back to the types of the package installed in the project (node_modules).
 *
 * Usage (run from inside the project):
 *   node ds-usage.mjs search <keyword...>      components whose name/id/path match every keyword
 *   node ds-usage.mjs show <Name...>           import, description, props, stories of each component
 *   node ds-usage.mjs list                     every component name in the manifest
 *
 * <Name> can be a code name (ComboBox) or a Figma component name (Input/Combo Box).
 *
 * Options:
 *   --url <manifest-url>  default: $DS_MANIFEST_URL or https://dev-design-system.syai.kr/manifests/components.json
 *   --refresh             ignore the cache (cached for 1 hour)
 *   --snippets            also print story code (story code is Storybook-only, not copy-paste usage)
 *   --types               skip the manifest and print the installed package's props types
 *
 * Exit codes: 0 ok, 1 usage/lookup error, 3 manifest unavailable and no installed package to fall back to.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

const PKG = "@itandsy/design-system";
const DEFAULT_URL = "https://dev-design-system.syai.kr/manifests/components.json";
const CACHE_TTL_MS = 60 * 60 * 1000;

const argv = process.argv.slice(2);
const flags = new Set();
let url = process.env.DS_MANIFEST_URL || DEFAULT_URL;
const args = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--url") url = argv[++i];
  else if (a.startsWith("--")) flags.add(a.slice(2));
  else args.push(a);
}
const [cmd, ...terms] = args;

function fail(msg, code = 1) {
  console.error(msg);
  process.exit(code);
}

const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9가-힣]/g, "");

// ---------- installed package (fallback + version check) ----------

function findInstalled() {
  let dir = process.cwd();
  for (;;) {
    const pj = path.join(dir, "node_modules", ...PKG.split("/"), "package.json");
    if (fs.existsSync(pj)) {
      const root = path.dirname(pj);
      return { root, version: JSON.parse(fs.readFileSync(pj, "utf8")).version };
    }
    const up = path.dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}

let dtsCache;
function dtsFiles(root) {
  if (dtsCache) return dtsCache;
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".d.ts")) out.push(p);
    }
  };
  const dist = path.join(root, "dist");
  if (fs.existsSync(dist)) walk(dist);
  return (dtsCache = out);
}

function isExported(installed, name) {
  const re = new RegExp(`export[^\\n]*\\b${name}\\b`);
  return dtsFiles(installed.root).some((f) => re.test(fs.readFileSync(f, "utf8")));
}

function findTypesFile(files, name) {
  return (
    files.find((f) => path.basename(f) === `${name}.types.d.ts`) ||
    files.find((f) => path.basename(f) === `${name}.d.ts`) ||
    files.find((f) => new RegExp(`(interface|type)\\s+${name}Props\\b`).test(fs.readFileSync(f, "utf8")))
  );
}

function printInstalledTypes(installed, term) {
  const files = dtsFiles(installed.root);
  // Code name (ComboBox) or Figma name (Input/Combo Box, Button/Icon/Normal, Button/Solid/Primary):
  // try the last segment, two adjacent segments joined (IconButton), the first segment, then all joined.
  const segs = term.split(/[\/>]/).map((s) => s.replace(/\s+/g, "")).filter(Boolean);
  const pairs = segs.flatMap((s, i) => (i ? [s + segs[i - 1], segs[i - 1] + s] : []));
  const tries = [...new Set([segs.at(-1), ...pairs, segs[0], segs.join("")])].filter(Boolean);
  let name = tries[0];
  let pick;
  for (const t of tries) {
    pick = findTypesFile(files, t);
    if (pick) {
      name = t;
      break;
    }
  }
  if (!pick) {
    console.log(`## ${term}\nNot found in installed ${PKG}@${installed.version}. Do not build it yourself; report it.`);
    return false;
  }
  const lines = fs.readFileSync(pick, "utf8").split(/\r?\n/);
  console.log(`## ${name} (types from installed ${PKG}@${installed.version})`);
  console.log(`file: ${path.relative(process.cwd(), pick).replaceAll("\\", "/")}`);
  console.log(lines.slice(0, 300).join("\n"));
  if (lines.length > 300) console.log(`… ${lines.length - 300} more lines; Read the file for the rest.`);
  return true;
}

// ---------- manifest ----------

async function loadManifest() {
  const cacheFile = path.join(
    os.tmpdir(),
    "ds-usage",
    crypto.createHash("sha1").update(url).digest("hex").slice(0, 12) + ".json",
  );
  if (!flags.has("refresh") && fs.existsSync(cacheFile)) {
    if (Date.now() - fs.statSync(cacheFile).mtimeMs < CACHE_TTL_MS) {
      return JSON.parse(fs.readFileSync(cacheFile, "utf8"));
    }
  }
  let res;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  } catch (e) {
    return { error: `cannot reach ${url} (${e.cause?.code || e.message})` };
  }
  if (!res.ok) return { error: `${url} returned HTTP ${res.status} (manifest not deployed?)` };
  let json;
  try {
    json = await res.json();
  } catch {
    return { error: `${url} did not return JSON` };
  }
  if (!json || typeof json.components !== "object") return { error: `${url} is not a components manifest` };
  fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
  fs.writeFileSync(cacheFile, JSON.stringify(json));
  return json;
}

function rank(components, term) {
  const segs = term.split(/[\/>]/).map(norm).filter(Boolean);
  const whole = norm(term);
  const scored = [];
  for (const c of components) {
    const n = norm(c.name);
    const hay = norm(c.id) + n + norm(c.path);
    let score = 0;
    if (n === whole) score = 100;
    else if (segs.length && n === segs.at(-1)) score = 90;
    else if (segs.length && n === segs.join("")) score = 85;
    // Button/Icon/Normal → IconButton: two adjacent segments joined in either order
    else if (segs.some((s, i) => i > 0 && (n === segs[i - 1] + s || n === s + segs[i - 1]))) score = 83;
    else if (segs.includes(n)) score = 80; // Button/Solid/Primary → Button
    else {
      // Figma names are often deeper than the code name (Button/Solid/Primary): drop trailing segments.
      for (let k = segs.length; k > 0; k--) {
        if (segs.slice(0, k).every((s) => hay.includes(s))) {
          score = 10 * k + (segs.slice(0, k).some((s) => n.includes(s)) ? 5 : 0);
          break;
        }
      }
    }
    if (score) scored.push({ c, score });
  }
  return scored.sort((a, b) => b.score - a.score || a.c.name.length - b.c.name.length);
}

const oneLine = (s, max = 200) => {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max) + "…" : t;
};

function printComponent(c, installed) {
  console.log(`## ${c.name}`);
  // The manifest import line also lists story-only helpers (StoryGrid, StateRow, ...). Print only the component.
  console.log(`import { ${c.name} } from "${PKG}";`);
  if (installed) {
    const ok = isExported(installed, c.name);
    console.log(
      `installed: ${PKG}@${installed.version} — ${ok ? "exported" : "NOT exported in this version (Storybook shows the latest release)"}`,
    );
  } else {
    console.log(`installed: ${PKG} not found in node_modules`);
  }
  if (c.description) console.log(`\n${c.description.trim()}`);

  const props = Object.values(c.reactDocgenTypescript?.props ?? {});
  if (props.length) {
    console.log(`\nProps (${props.length}):`);
    for (const p of props) {
      const type = p.type?.raw || p.type?.name || "?";
      const def = p.defaultValue?.value != null ? ` = ${p.defaultValue.value}` : "";
      const desc = p.description ? ` — ${oneLine(p.description)}` : "";
      console.log(`- ${p.name}${p.required ? "" : "?"}: ${oneLine(type, 160)}${def}${desc}`);
    }
  }
  if (c.stories?.length) {
    console.log(`\nStories:`);
    for (const s of c.stories) {
      console.log(`- ${s.name}${s.description ? ` — ${oneLine(s.description)}` : ""}`);
      if (flags.has("snippets") && s.snippet) console.log("  ```tsx\n  " + s.snippet.replace(/\r?\n/g, "\n  ") + "\n  ```");
    }
  }
  console.log("");
}

// ---------- main ----------

if (!cmd || !["search", "show", "list"].includes(cmd)) {
  fail("usage: ds-usage.mjs search <keyword...> | show <Name...> | list  [--url u] [--refresh] [--snippets] [--types]");
}
if (cmd !== "list" && !terms.length) fail(`${cmd} needs at least one argument`);

const installed = findInstalled();
const manifest = flags.has("types") ? { error: "--types given" } : await loadManifest();

if (manifest.error) {
  if (!installed) fail(`Manifest unavailable: ${manifest.error}\nAnd ${PKG} is not installed here. Run from inside the project.`, 3);
  console.log(`Manifest unavailable: ${manifest.error}\nFalling back to installed ${PKG}@${installed.version} types.\n`);
  if (cmd === "show") {
    for (const t of terms) printInstalledTypes(installed, t);
  } else {
    const re = terms.map((t) => new RegExp(norm(t), "i"));
    const names = [
      ...new Set(
        dtsFiles(installed.root)
          .map((f) => path.basename(f).replace(/(\.types)?\.d\.ts$/, ""))
          .filter((n) => /^[A-Z]/.test(n) && !/\.(variants|context)$/.test(n)),
      ),
    ].sort();
    const hits = cmd === "list" ? names : names.filter((n) => re.every((r) => r.test(norm(n))));
    console.log(hits.join("\n") || "no match");
  }
  process.exit(0);
}

const components = Object.values(manifest.components);

if (cmd === "list") {
  console.log(components.map((c) => c.name).sort().join("\n"));
} else if (cmd === "search") {
  const keys = terms.map(norm);
  const hits = components.filter((c) => {
    const hay = norm(c.id) + norm(c.name) + norm(c.path) + norm(c.description);
    return keys.every((k) => hay.includes(k));
  });
  if (!hits.length) console.log("no match");
  for (const c of hits.slice(0, 30)) console.log(`${c.name}  [${c.id}]  ${oneLine(c.description, 100)}`);
  if (hits.length > 30) console.log(`… ${hits.length - 30} more; narrow the keywords`);
} else {
  for (const t of terms) {
    const r = rank(components, t);
    if (!r.length) {
      console.log(`## ${t}\nNo component in the manifest matches. Do not build it yourself; report it.\n`);
      continue;
    }
    const top = r.filter((x) => x.score === r[0].score);
    if (top.length > 1 && r[0].score < 85) {
      console.log(`## ${t}\nSeveral candidates; run show with one of: ${top.slice(0, 8).map((x) => x.c.name).join(", ")}\n`);
      continue;
    }
    printComponent(r[0].c, installed);
  }
}
