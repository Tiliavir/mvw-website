import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const roots = ["content", "data"];
const annotations = new Set(["$schema", "$defs", "title", "description", "default"]);
const supported = new Set([
  ...annotations,
  "$ref",
  "anyOf",
  "type",
  "enum",
  "format",
  "required",
  "properties",
  "patternProperties",
  "additionalProperties",
  "items",
  "minItems",
  "minimum",
  "maximum",
]);

function isCalendarDay(day) {
  const parsed = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === day;
}

const dateTime = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

const formats = {
  date: (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && isCalendarDay(v),
  "date-time": (v) => dateTime.test(v) && isCalendarDay(v.slice(0, 10)),
  uri: (v) => URL.canParse(v),
  "uri-reference": (v) => URL.canParse(v, "https://example.invalid/"),
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
};

const types = {
  object: (v) => typeof v === "object" && v !== null && !Array.isArray(v),
  array: Array.isArray,
  string: (v) => typeof v === "string",
  number: (v) => typeof v === "number",
  integer: Number.isInteger,
  boolean: (v) => typeof v === "boolean",
};

function dataFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return dataFiles(path);
    return entry.name.endsWith(".json") && !entry.name.endsWith(".schema.json") ? [path] : [];
  });
}

function checkKeywords(schema, path) {
  for (const keyword of Object.keys(schema)) {
    if (!supported.has(keyword)) {
      throw new Error(`Schema keyword "${keyword}" at ${path} is not supported by scripts/validate-data.mjs`);
    }
  }
}

function checkRef(value, schema, root, path, errors) {
  const ref = /^#\/\$defs\/(.+)$/.exec(schema.$ref);
  if (!ref || !root.$defs?.[ref[1]]) {
    throw new Error(`Unresolvable $ref "${schema.$ref}" at ${path}`);
  }
  validate(value, root.$defs[ref[1]], root, path, errors);
}

function checkAnyOf(value, schema, root, path, errors) {
  const branches = schema.anyOf.map((sub) => {
    const branchErrors = [];
    validate(value, sub, root, path, branchErrors);
    return branchErrors;
  });
  if (branches.every((branchErrors) => branchErrors.length > 0)) {
    errors.push(`${path}: matches none of anyOf (${branches.map((b) => b.join("; ")).join(" | ")})`);
  }
}

function checkType(value, schema, path, errors) {
  const check = types[schema.type];
  if (!check) throw new Error(`Unsupported type "${schema.type}" at ${path}`);
  if (check(value)) return true;
  errors.push(`${path}: expected ${schema.type}, got ${JSON.stringify(value)}`);
  return false;
}

function checkScalar(value, schema, path, errors) {
  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(`${path}: ${JSON.stringify(value)} is not one of ${schema.enum.join(", ")}`);
  }
  if (schema.format) {
    const check = formats[schema.format];
    if (!check) throw new Error(`Unsupported format "${schema.format}" at ${path}`);
    if (typeof value === "string" && !check(value)) {
      errors.push(`${path}: ${JSON.stringify(value)} is not a valid ${schema.format}`);
    }
  }
  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${path}: ${value} < ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${path}: ${value} > ${schema.maximum}`);
  }
}

function checkArray(value, schema, root, path, errors) {
  if (schema.minItems !== undefined && value.length < schema.minItems) {
    errors.push(`${path}: needs at least ${schema.minItems} item(s)`);
  }
  if (schema.items) {
    value.forEach((item, i) => validate(item, schema.items, root, `${path}[${i}]`, errors));
  }
}

function subschemas(schema, key) {
  const matches = schema.properties?.[key] ? [schema.properties[key]] : [];
  for (const [pattern, sub] of Object.entries(schema.patternProperties ?? {})) {
    if (new RegExp(pattern, "u").test(key)) matches.push(sub);
  }
  return matches;
}

function checkObject(value, schema, root, path, errors) {
  for (const key of schema.required ?? []) {
    if (!(key in value)) errors.push(`${path}: missing "${key}"`);
  }
  for (const [key, child] of Object.entries(value)) {
    if (path === "$" && key === "$schema") continue;
    const matches = subschemas(schema, key);
    if (matches.length === 0 && schema.additionalProperties === false) {
      errors.push(`${path}.${key}: unexpected property`);
    }
    for (const sub of matches) validate(child, sub, root, `${path}.${key}`, errors);
  }
}

function validate(value, schema, root, path, errors) {
  checkKeywords(schema, path);
  if (schema.$ref) checkRef(value, schema, root, path, errors);
  if (schema.anyOf) checkAnyOf(value, schema, root, path, errors);
  if (schema.type && !checkType(value, schema, path, errors)) return;
  checkScalar(value, schema, path, errors);
  if (Array.isArray(value)) checkArray(value, schema, root, path, errors);
  if (types.object(value)) checkObject(value, schema, root, path, errors);
}

let failed = false;
for (const file of roots.flatMap(dataFiles)) {
  const data = JSON.parse(readFileSync(file, "utf8"));
  if (typeof data.$schema !== "string") {
    console.error(`${file}: no "$schema" pointing to its local schema file`);
    failed = true;
    continue;
  }
  const schemaFile = resolve(dirname(file), data.$schema);
  const schema = JSON.parse(readFileSync(schemaFile, "utf8"));
  const errors = [];
  validate(data, schema, schema, "$", errors);
  if (errors.length > 0) {
    failed = true;
    console.error(`${file} (${relative(".", schemaFile)}):`);
    for (const error of errors) console.error(`  ${error}`);
  }
}

if (failed) process.exit(1);
console.log("Data files match their schemas.");
