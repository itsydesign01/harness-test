// Looks up OpenAPI operations from a Scalar API docs page without loading the whole spec into context.
// The page embeds the spec in `Scalar.createApiReference('#app', { "content": { ...openapi... } })`;
// this script cuts that object out, caches it, and prints only what was asked for.
// A raw OpenAPI JSON URL and a Scalar config with `url` instead of `content` also work.
//
// Usage: api-spec.mjs [--url <docs-url>] [--refresh] [--json] [--name <Base>] <command> [args]
//   info                      API title, version and description (auth flow etc.)
//   tags                      tags with operation counts
//   search <keyword...>       one line per matching operation (all keywords, case-insensitive)
//   show [METHOD] <path>      one operation with every $ref expanded
//   types METHOD <path>       TypeScript types for one operation, copied 1:1 from the spec:
//                             <Base>PathParams, <Base>Params (query), <Base>Request (body) and
//                             <Base>Response (the `data` of a { success, data } envelope).
//                             <Base> is --name, or the operationId in PascalCase.
// The docs URL is --url, or the project's backend API base URL plus "/docs": the first
// non-empty `*API_BASE_URL` in .env.local, .env.development.local, .env.development or .env
// at the project root (the nearest folder above the current one that has package.json).

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const METHODS = ["get", "post", "put", "patch", "delete", "head", "options"];
const CACHE_TTL_MS = 10 * 60 * 1000;
const SEARCH_LIMIT = 40;
const BACKSLASH = "\\";

// ============================================
// 1. Arguments
// ============================================

const opts = { url: "", refresh: false, json: false, name: "" };
const positional = [];
for (let i = 2; i < process.argv.length; i++) {
  const arg = process.argv[i];
  if (arg === "--url") opts.url = process.argv[++i] || "";
  else if (arg === "--name") opts.name = process.argv[++i] || "";
  else if (arg === "--refresh") opts.refresh = true;
  else if (arg === "--json") opts.json = true;
  else positional.push(arg);
}
const [command, ...params] = positional;

function fail(message) {
  console.error(message);
  process.exit(1);
}

// ============================================
// 2. Loading the spec
// ============================================

/** Returns the text of `text` from the `{` at `start` to its matching `}`, skipping braces inside strings. */
function sliceBalanced(text, start) {
  let depth = 0;
  let quote = "";
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === BACKSLASH) i++;
      else if (c === quote) quote = "";
      continue;
    }
    if (c === '"' || c === "'" || c === "`") quote = c;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return text.slice(start, i + 1);
  }
  throw new Error("unbalanced braces");
}

/** Finds the spec (or a spec URL) in a docs page or a raw JSON response. */
function extractSpec(text) {
  const trimmed = text.trimStart();
  if (trimmed.startsWith("{")) return { spec: JSON.parse(trimmed) };

  const call = text.indexOf("createApiReference(");
  if (call >= 0) {
    try {
      const config = JSON.parse(sliceBalanced(text, text.indexOf("{", call)));
      if (config.content) {
        return { spec: typeof config.content === "string" ? JSON.parse(config.content) : config.content };
      }
      if (config.url) return { specUrl: config.url };
    } catch {
      // The config is JavaScript rather than JSON; fall back to the bare "openapi" object below.
    }
  }

  const key = text.indexOf('"openapi"');
  if (key < 0) throw new Error("no OpenAPI spec found in the page (is this a Scalar docs URL?)");
  return { spec: JSON.parse(sliceBalanced(text, text.lastIndexOf("{", key))) };
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { accept: "application/json, text/html;q=0.9" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`GET ${url} -> HTTP ${res.status}`);
  return res.text();
}

const ENV_FILES = [".env.local", ".env.development.local", ".env.development", ".env"];

/** Nearest folder at or above the current one that has package.json, or null. */
function projectRoot() {
  let dir = process.cwd();
  while (!existsSync(join(dir, "package.json"))) {
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
  return dir;
}

/** The backend API base URL from the project's env files, with where it came from. */
function apiBaseFromEnv() {
  const root = projectRoot();
  if (!root) return null;
  for (const file of ENV_FILES) {
    const path = join(root, file);
    if (!existsSync(path)) continue;
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const match = line.match(/^\s*(?:export\s+)?([A-Z0-9_]*API_BASE_URL)\s*=\s*(.*)$/);
      if (!match) continue;
      const value = match[2].replace(/\s+#.*$/, "").trim().replace(/^(["'])(.*)\1$/, "$2");
      if (/^https?:\/\//.test(value)) return { url: value, source: `${file} ${match[1]}` };
    }
  }
  return null;
}

async function loadSpec() {
  if (!opts.url) {
    const base = apiBaseFromEnv();
    if (!base) {
      fail(
        "No API docs URL. The project's .env files have no *API_BASE_URL value " +
          `(checked ${ENV_FILES.join(", ")}). Pass --url <docs-url>.`,
      );
    }
    opts.url = `${base.url.replace(/\/+$/, "")}/docs`;
    console.error(`docs: ${opts.url} (from ${base.source})`);
  }
  const cacheDir = join(tmpdir(), "harness-api-spec");
  const cacheFile = join(cacheDir, createHash("sha1").update(opts.url).digest("hex").slice(0, 16) + ".json");

  if (!opts.refresh) {
    try {
      if (Date.now() - statSync(cacheFile).mtimeMs < CACHE_TTL_MS) return JSON.parse(readFileSync(cacheFile, "utf8"));
    } catch {
      // No usable cache; fetch below.
    }
  }

  let found;
  try {
    found = extractSpec(await fetchText(opts.url));
    if (found.specUrl) found = extractSpec(await fetchText(new URL(found.specUrl, opts.url).href));
  } catch (error) {
    fail(`Could not load the API spec from ${opts.url}: ${error.message}`);
  }
  if (!found.spec?.paths) fail(`The document at ${opts.url} has no "paths"; it is not an OpenAPI spec.`);

  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(cacheFile, JSON.stringify(found.spec));
  return found.spec;
}

// ============================================
// 3. Spec helpers
// ============================================

let spec;

function resolveRef(ref) {
  if (!ref.startsWith("#/")) return {};
  return ref
    .slice(2)
    .split("/")
    .map((part) => part.replace(/~1/g, "/").replace(/~0/g, "~"))
    .reduce((node, part) => node?.[part], spec) ?? {};
}

/** Follows `$ref` until it reaches a real object. */
function deref(node) {
  const seen = new Set();
  while (node?.$ref && !seen.has(node.$ref)) {
    seen.add(node.$ref);
    node = resolveRef(node.$ref);
  }
  return node ?? {};
}

function listOperations() {
  const ops = [];
  for (const [path, item] of Object.entries(spec.paths)) {
    for (const method of METHODS) {
      if (item[method]) ops.push({ method: method.toUpperCase(), path, op: item[method], item });
    }
  }
  return ops;
}

/** Base path of the first server (e.g. "/api/v1"), so full request URLs can be matched to spec paths. */
function serverBasePath() {
  const url = spec.servers?.[0]?.url;
  if (!url) return "";
  try {
    return new URL(url, "http://x").pathname.replace(/\/$/, "");
  } catch {
    return "";
  }
}

// ============================================
// 4. Schema rendering (TypeScript-like, compact)
// ============================================

/** True when `type` has a top-level `|` or `&`, so it needs parentheses before `[]`. */
function isCompound(type) {
  let depth = 0;
  let quote = false;
  for (let i = 0; i < type.length; i++) {
    const c = type[i];
    if (c === '"' && type[i - 1] !== BACKSLASH) quote = !quote;
    if (quote) continue;
    if ("{([".includes(c)) depth++;
    else if ("})]".includes(c)) depth--;
    else if (depth === 0 && (c === "|" || c === "&")) return true;
  }
  return false;
}

function propertyKey(key) {
  return /^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
}

/** Description and constraints shown as a trailing `// comment`. */
function notes(schema) {
  const parts = [];
  if (schema.description) parts.push(String(schema.description).replace(/\s+/g, " ").trim());
  if (schema.deprecated) parts.push("deprecated");
  if (schema.default !== undefined) parts.push(`default ${JSON.stringify(schema.default)}`);
  for (const [key, label] of [
    ["minLength", "minLength"],
    ["maxLength", "maxLength"],
    ["minimum", "min"],
    ["maximum", "max"],
    ["minItems", "minItems"],
    ["maxItems", "maxItems"],
    ["pattern", "pattern"],
  ]) {
    if (schema[key] !== undefined) parts.push(`${label} ${schema[key]}`);
  }
  return parts.join(", ");
}

function renderObject(schema, depth, seen) {
  const props = schema.properties || {};
  const keys = Object.keys(props);
  const extra = schema.additionalProperties;
  if (!keys.length) {
    if (extra && typeof extra === "object") return `Record<string, ${renderType(extra, depth, seen)}>`;
    return extra === false ? "{}" : "object";
  }
  const required = new Set(schema.required || []);
  const pad = "  ".repeat(depth + 1);
  const lines = keys.map((key) => {
    const prop = props[key];
    const resolved = deref(prop);
    const note = notes({ ...resolved, description: prop.description ?? resolved.description });
    const optional = required.has(key) ? "" : "?";
    return `${pad}${propertyKey(key)}${optional}: ${renderType(prop, depth + 1, seen)};${note ? ` // ${note}` : ""}`;
  });
  if (extra && typeof extra === "object") lines.push(`${pad}[key: string]: ${renderType(extra, depth + 1, seen)};`);
  return `{\n${lines.join("\n")}\n${"  ".repeat(depth)}}`;
}

function renderBase(type, schema, depth, seen) {
  switch (type) {
    case "object":
      return renderObject(schema, depth, seen);
    case "array": {
      const item = renderType(schema.items, depth, seen);
      return `${isCompound(item) ? `(${item})` : item}[]`;
    }
    case "string":
      return schema.format ? `string(${schema.format})` : "string";
    case "integer":
    case "number":
    case "boolean":
    case "null":
      return type;
    default:
      return "unknown";
  }
}

/** Renders a schema; `seen` holds the $ref names being expanded, so recursive schemas print their name. */
function renderType(schema, depth = 0, seen = new Set()) {
  if (!schema || typeof schema !== "object") return "unknown";
  if (schema.$ref) {
    const name = schema.$ref.split("/").pop();
    if (seen.has(name)) return name;
    return renderType(resolveRef(schema.$ref), depth, new Set([...seen, name]));
  }

  let type;
  if ("const" in schema) type = JSON.stringify(schema.const);
  else if (schema.enum) type = schema.enum.map((value) => JSON.stringify(value)).join(" | ");
  else if (schema.oneOf || schema.anyOf) {
    type = (schema.oneOf || schema.anyOf).map((s) => renderType(s, depth, seen)).join(" | ");
  } else if (schema.allOf) type = schema.allOf.map((s) => renderType(s, depth, seen)).join(" & ");
  else {
    const inferred = schema.properties ? "object" : schema.items ? "array" : undefined;
    const types = Array.isArray(schema.type) ? schema.type : [schema.type ?? inferred];
    type = types.map((t) => renderBase(t, schema, depth, seen)).join(" | ");
  }
  return schema.nullable ? `${type} | null` : type;
}

// ============================================
// 5. Commands
// ============================================

function cmdInfo() {
  const { title, version, description } = spec.info || {};
  console.log(`${title ?? "(untitled)"} ${version ?? ""}`.trim());
  if (description) console.log(`\n${description}`);
}

function cmdTags() {
  const counts = new Map();
  for (const { op } of listOperations()) {
    for (const tag of op.tags?.length ? op.tags : ["(no tag)"]) counts.set(tag, (counts.get(tag) || 0) + 1);
  }
  for (const [tag, count] of [...counts].sort((a, b) => b[1] - a[1])) console.log(`${String(count).padStart(4)}  ${tag}`);
}

function findOperations(keywords) {
  const needles = keywords.map((k) => k.toLowerCase());
  return listOperations().filter(({ method, path, op }) => {
    const haystack = [method, path, op.summary, op.operationId, op.description, ...(op.tags || [])]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return needles.every((needle) => haystack.includes(needle));
  });
}

function cmdSearch(keywords, hits = findOperations(keywords)) {
  if (!keywords.length) fail("Usage: search <keyword...>");
  for (const { method, path, op } of hits.slice(0, SEARCH_LIMIT)) {
    const tag = op.tags?.length ? `  [${op.tags.join(", ")}]` : "";
    console.log(`${method.padEnd(7)}${path}  ${op.summary ?? ""}${tag}`);
  }
  if (hits.length > SEARCH_LIMIT) console.log(`... ${hits.length - SEARCH_LIMIT} more; add keywords to narrow it down`);
  console.log(`(${hits.length} matches)`);
}

/** Normalizes a path argument: full URL or query string allowed, server base path (e.g. /api/v1) removed. */
function normalizePath(raw) {
  let path = raw;
  if (/^https?:\/\//.test(path)) path = new URL(path).pathname;
  path = path.split("?")[0];
  if (!path.startsWith("/")) path = `/${path}`;
  const base = serverBasePath();
  if (base && path.startsWith(`${base}/`) && !spec.paths[path]) path = path.slice(base.length);
  return path.length > 1 ? path.replace(/\/$/, "") : path;
}

/** Spec paths matching `path` exactly, or by template (`/users/{id}` matches `/users/42`). */
function matchPaths(path) {
  if (spec.paths[path]) return [path];
  const segments = path.split("/");
  return Object.keys(spec.paths).filter((candidate) => {
    const parts = candidate.split("/");
    return parts.length === segments.length && parts.every((p, i) => p === segments[i] || /^\{.+\}$/.test(p));
  });
}

function renderOperation({ method, path, op, item }) {
  const out = [`${method} ${path}`];
  if (op.summary) out.push(`summary: ${op.summary}`);
  if (op.operationId) out.push(`operationId: ${op.operationId}`);
  if (op.tags?.length) out.push(`tags: ${op.tags.join(", ")}`);
  if (op.deprecated) out.push("deprecated: true");
  const security = op.security ?? spec.security;
  if (security) {
    const schemes = [...new Set(security.flatMap((entry) => Object.keys(entry)))];
    out.push(`auth: ${schemes.length ? schemes.join(" | ") : "none"}`);
  }
  if (op.description) out.push(`description: ${op.description.trim()}`);

  const parameters = [...(item.parameters || []), ...(op.parameters || [])].map(deref);
  if (parameters.length) {
    out.push("params:");
    for (const p of parameters) {
      const note = notes({ ...deref(p.schema), description: p.description, deprecated: p.deprecated });
      out.push(`  ${p.in} ${p.name}${p.required ? "" : "?"}: ${renderType(p.schema, 1)}${note ? ` // ${note}` : ""}`);
    }
  }

  if (op.requestBody) {
    const body = deref(op.requestBody);
    for (const [contentType, media] of Object.entries(body.content || {})) {
      out.push(`body (${contentType}${body.required ? ", required" : ""}): ${renderType(media.schema, 0)}`);
    }
  }

  out.push("responses:");
  const printed = new Map();
  for (const [status, raw] of Object.entries(op.responses || {})) {
    const response = deref(raw);
    const description = response.description ? ` // ${response.description.replace(/\s+/g, " ").trim()}` : "";
    const contents = Object.entries(response.content || {});
    if (!contents.length) out.push(`  ${status}${description}`);
    for (const [contentType, media] of contents) {
      const type = renderType(media.schema, 2);
      const same = printed.get(type);
      out.push(`  ${status} ${contentType}${description}`);
      out.push(same ? `    (same schema as ${same})` : `    ${type}`);
      if (!same) printed.set(type, status);
    }
  }
  return out.join("\n");
}

/** Expands every $ref for --json output; recursive references stay as their schema name. */
function expand(node, seen = new Set()) {
  if (Array.isArray(node)) return node.map((n) => expand(n, seen));
  if (!node || typeof node !== "object") return node;
  if (node.$ref) {
    const name = node.$ref.split("/").pop();
    return seen.has(name) ? { $ref: name } : expand(resolveRef(node.$ref), new Set([...seen, name]));
  }
  return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, expand(v, seen)]));
}

/** Operations for `[METHOD] <path>` arguments; prints suggestions and exits when nothing matches. */
function findTargets(args, usage) {
  let method;
  let rawPath = args[0];
  if (args.length > 1 && METHODS.includes(args[0].toLowerCase())) [method, rawPath] = [args[0].toUpperCase(), args[1]];
  if (!rawPath) fail(`Usage: ${usage}`);

  const path = normalizePath(rawPath);
  const paths = matchPaths(path);
  const ops = listOperations().filter((o) => paths.includes(o.path) && (!method || o.method === method));
  if (ops.length) return ops;

  // Suggest operations for the most specific path segment that still matches something.
  console.log(`No operation for ${method ?? "any method"} ${path}.`);
  const segments = path.split("/").filter((s) => s && !s.startsWith("{")).reverse();
  for (const segment of segments) {
    const hits = findOperations([segment]);
    if (!hits.length) continue;
    console.log(`Operations whose path or summary contains "${segment}":`);
    cmdSearch([segment], hits);
    break;
  }
  process.exit(1);
}

function cmdShow(args) {
  const ops = findTargets(args, "show [METHOD] <path>");
  for (const [i, o] of ops.entries()) {
    if (i) console.log("\n---\n");
    if (opts.json) {
      const parameters = [...(o.item.parameters || []), ...(o.op.parameters || [])];
      console.log(JSON.stringify(expand({ method: o.method, path: o.path, ...o.op, parameters })));
    } else {
      console.log(renderOperation(o));
    }
  }
}

// ============================================
// 6. TypeScript types (`types` command)
// ============================================

/** One-line TSDoc text: description plus format and constraints, with `*\/` made harmless. */
function tsDoc(schema) {
  const parts = [];
  if (schema.description) parts.push(String(schema.description).replace(/\s+/g, " ").trim());
  const extra = [];
  if (schema.format) extra.push(`format ${schema.format}`);
  const constraints = notes({ ...schema, description: undefined, deprecated: undefined });
  if (constraints) extra.push(constraints);
  if (extra.length) parts.push(`(${extra.join(", ")})`);
  const text = parts.join(" ").replace(/\*\//g, "*\\/");
  const tags = schema.deprecated ? " @deprecated" : "";
  return text || tags ? `/** ${text}${tags} */` : "";
}

/** Like renderType, but always valid TypeScript, with descriptions as TSDoc above each property. */
function tsType(schema, depth = 0, seen = new Set()) {
  if (!schema || typeof schema !== "object") return "unknown";
  if (schema.$ref) {
    const name = schema.$ref.split("/").pop();
    if (seen.has(name)) return `unknown /* recursive: ${name} */`;
    return tsType(resolveRef(schema.$ref), depth, new Set([...seen, name]));
  }

  let type;
  if ("const" in schema) type = JSON.stringify(schema.const);
  else if (schema.enum) type = schema.enum.map((value) => JSON.stringify(value)).join(" | ");
  else if (schema.oneOf || schema.anyOf) {
    type = (schema.oneOf || schema.anyOf).map((s) => tsType(s, depth, seen)).join(" | ");
  } else if (schema.allOf) type = schema.allOf.map((s) => tsType(s, depth, seen)).join(" & ");
  else {
    const inferred = schema.properties ? "object" : schema.items ? "array" : undefined;
    const types = Array.isArray(schema.type) ? schema.type : [schema.type ?? inferred];
    type = types.map((t) => tsBase(t, schema, depth, seen)).join(" | ");
  }
  return schema.nullable ? `${type} | null` : type;
}

function tsBase(type, schema, depth, seen) {
  switch (type) {
    case "object":
      return tsObject(schema, depth, seen);
    case "array": {
      const item = tsType(schema.items, depth, seen);
      return `${isCompound(item) ? `(${item})` : item}[]`;
    }
    case "string":
      // A binary string is a file in a multipart upload; the browser sends a File/Blob.
      return schema.format === "binary" ? "Blob" : "string";
    case "boolean":
    case "null":
      return type;
    case "integer":
    case "number":
      return "number";
    default:
      return "unknown";
  }
}

function tsObject(schema, depth, seen) {
  const props = schema.properties || {};
  const keys = Object.keys(props);
  const extra = schema.additionalProperties;
  if (!keys.length) {
    if (extra && typeof extra === "object") return `Record<string, ${tsType(extra, depth, seen)}>`;
    return extra === false ? "Record<string, never>" : "Record<string, unknown>";
  }
  const required = new Set(schema.required || []);
  const pad = "  ".repeat(depth + 1);
  const lines = [];
  for (const key of keys) {
    const prop = props[key];
    const resolved = deref(prop);
    const doc = tsDoc({ ...resolved, description: prop.description ?? resolved.description });
    if (doc) lines.push(`${pad}${doc}`);
    lines.push(`${pad}${propertyKey(key)}${required.has(key) ? "" : "?"}: ${tsType(prop, depth + 1, seen)};`);
  }
  if (extra && typeof extra === "object") lines.push(`${pad}[key: string]: ${tsType(extra, depth + 1, seen)};`);
  return `{\n${lines.join("\n")}\n${"  ".repeat(depth)}}`;
}

function pascalCase(text) {
  return text
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join("");
}

/** Parameters of one location (`path` or `query`) as an object schema, so tsType can render them. */
function parameterSchema(parameters, location) {
  const list = parameters.filter((p) => p.in === location);
  if (!list.length) return null;
  const properties = {};
  for (const p of list) properties[p.name] = { ...deref(p.schema), description: p.description, deprecated: p.deprecated };
  return { type: "object", properties, required: list.filter((p) => p.required).map((p) => p.name) };
}

/** The success response body, and the `data` schema when it is wrapped in a { success, data } envelope. */
function successSchema(op) {
  const entry = Object.entries(op.responses || {}).find(([status]) => /^2/.test(status));
  if (!entry) return { schema: null, note: "no 2xx response in the spec" };
  const [status, raw] = entry;
  const content = Object.entries(deref(raw).content || {});
  if (!content.length) return { schema: null, note: `${status} has no body` };
  const [contentType, media] = content.find(([type]) => type.includes("json")) ?? content[0];
  // The envelope may be one object or an allOf of a shared envelope and a { data } part.
  const body = deref(media.schema);
  const props = Object.assign({}, ...[body, ...(body.allOf || []).map(deref)].map((part) => part.properties || {}));
  if ("success" in props && "data" in props) {
    return { schema: props.data, note: `${status} ${contentType}, the \`data\` of the { success, data } envelope` };
  }
  if ("success" in props) return { schema: null, note: `${status} returns an envelope without \`data\`` };
  return { schema: media.schema, note: `${status} ${contentType}, not wrapped in an envelope` };
}

function cmdTypes(args) {
  const ops = findTargets(args, "types METHOD <path>");
  if (ops.length > 1) fail(`${ops.length} methods on this path (${ops.map((o) => o.method).join(", ")}); pass the METHOD.`);
  const [{ method, path, op, item }] = ops;
  const base = opts.name || (op.operationId ? pascalCase(op.operationId) : "");
  if (!base) fail("This operation has no operationId; pass --name <Base> (e.g. --name GetPosts).");

  const parameters = [...(item.parameters || []), ...(op.parameters || [])].map(deref);
  const out = [`// ${method} ${path}${op.summary ? ` — ${op.summary}` : ""}`, "// Generated from the API spec: field names, optionality and enum values are the spec's."];
  // An object shape becomes an `interface` (project type rule); unions, arrays, maps and nullable stay `type`.
  const isPlainObject = (schema) => {
    const s = deref(schema);
    if ("const" in s || s.enum || s.oneOf || s.anyOf || s.allOf || s.nullable) return false;
    const types = Array.isArray(s.type) ? s.type : [s.type ?? (s.properties ? "object" : undefined)];
    return types.length === 1 && types[0] === "object" && Object.keys(s.properties || {}).length > 0;
  };
  const emit = (name, doc, schema) => {
    if (!schema) return;
    const declaration = isPlainObject(schema)
      ? `export interface ${name} ${tsType(schema)}`
      : `export type ${name} = ${tsType(schema)};`;
    out.push("", `/** ${doc} */`, declaration);
  };

  emit(`${base}PathParams`, "Path parameters", parameterSchema(parameters, "path"));
  emit(`${base}Params`, "Query parameters", parameterSchema(parameters, "query"));
  if (op.requestBody) {
    const body = deref(op.requestBody);
    const [contentType, media] = Object.entries(body.content || {})[0] ?? [];
    if (media) emit(`${base}Request`, `Request body (${contentType}${body.required ? ", required" : ""})`, media.schema);
  }
  const success = successSchema(op);
  if (success.schema) emit(`${base}Response`, `Response: ${success.note}`, success.schema);
  else out.push("", `// No response type: ${success.note}.`);

  console.log(out.join("\n"));
}

// ============================================
// 7. Entry point
// ============================================

const commands = {
  info: cmdInfo,
  tags: cmdTags,
  search: () => cmdSearch(params),
  show: () => cmdShow(params),
  types: () => cmdTypes(params),
};
if (!commands[command]) {
  fail(
    "Usage: api-spec.sh [--url <docs-url>] [--refresh] [--json] [--name <Base>] " +
      "<info | tags | search <keyword...> | show [METHOD] <path> | types METHOD <path>>",
  );
}
spec = await loadSpec();
commands[command]();
