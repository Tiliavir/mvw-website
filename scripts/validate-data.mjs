import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const roots = ["content", "data"];

function dataFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return dataFiles(path);
    return entry.name.endsWith(".json") && !entry.name.endsWith(".schema.json") ? [path] : [];
  });
}

const ajv = new Ajv2020({ allErrors: true, strict: true });
addFormats(ajv);

const compiled = new Map();
function validatorFor(schemaFile) {
  if (!compiled.has(schemaFile)) {
    compiled.set(schemaFile, ajv.compile(JSON.parse(readFileSync(schemaFile, "utf8"))));
  }
  return compiled.get(schemaFile);
}

let failed = false;
for (const file of roots.flatMap(dataFiles)) {
  const data = JSON.parse(readFileSync(file, "utf8"));
  if (typeof data.$schema !== "string") {
    console.error(`${file}: no "$schema" pointing to its local schema file`);
    failed = true;
    continue;
  }
  const validate = validatorFor(resolve(dirname(file), data.$schema));
  if (!validate(data)) {
    failed = true;
    console.error(`${file}:`);
    for (const error of validate.errors) {
      console.error(`  ${error.instancePath || "/"} ${error.message} ${JSON.stringify(error.params)}`);
    }
  }
}

if (failed) process.exit(1);
console.log("Data files match their schemas.");
