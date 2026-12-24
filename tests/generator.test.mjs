import { strict as a } from "node:assert";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { generate } from "../dist/index.js";
import Ajv from "ajv/dist/2020.js";
import formats from "ajv-formats";
import { buildSchema, validateSchema } from "graphql";
import parser from "@apidevtools/swagger-parser";
import ts from "typescript";
const load = (s) =>
  JSON.parse(
    readFileSync(new URL("../fixtures/" + s + ".json", import.meta.url)),
  );
for (const n of ["ledger", "cup"])
  test(n + " compiles and matches the declared wire contract", async () => {
    const d = load(n),
      g = generate(d),
      rows = load(n + "-items");
    a.deepEqual(g, generate(d));
    const ajv = new Ajv({ strict: true });
    formats(ajv);
    const valid = ajv.compile(g.jsonSchema);
    for (const r of rows) a.equal(valid(r), true, JSON.stringify(valid.errors));
    a.equal(valid({ ...rows[0], leak: true }), false);
    a.deepEqual(validateSchema(buildSchema(g.graphql)), []);
    await parser.validate(structuredClone(g.openapi));
    const result = ts.transpileModule(g.typescript, {
      reportDiagnostics: true,
      compilerOptions: { strict: true },
    });
    a.deepEqual(result.diagnostics, []);
    for (const [k, kind] of Object.entries(d.items)) {
      a.equal(g.mapping[k].key.length, kind.parents.length + 1);
      a.deepEqual(g.graph[k].refs, kind.refs);
      a.deepEqual(
        g.cache[k].key.map((x) => x.kt),
        [k, ...kind.parents],
      );
      a.ok(g.playbook.includes(k));
      a.ok(g.openapi.paths["/" + k + "/{identity}"].put.responses[412]);
    }
    a.match(g.postgres, /DEFERRABLE INITIALLY DEFERRED/);
  });
test("long identifiers and language keywords cannot collide", () => {
  const d = load("ledger"),
    k = "X".repeat(63);
  d.items[k + "a"] = structuredClone(d.items.merchant);
  d.items[k + "b"] = structuredClone(d.items.merchant);
  d.items.merchant.fields = {
    class: { type: "boolean" },
    type: { type: "string" },
    [k + "x"]: { type: "integer" },
  };
  const g = generate(d);
  a.notEqual(g.mapping[k + "a"].table, g.mapping[k + "b"].table);
  a.ok(g.mapping.merchant.fields[k + "x"].length < 64);
  a.match(g.rust, /field_type:/);
  a.match(g.python, /"class": bool/);
  a.deepEqual(validateSchema(buildSchema(g.graphql)), []);
});

test("generated event rules are independent across outputs, fields and calls", () => {
  const d = load("ledger");
  const { jsonSchema, openapi } = generate(d);
  const events = jsonSchema.$defs.Events.properties;
  const expected = events.updated.properties.at.pattern;
  events.created.properties.at.pattern = "changed";
  a.equal(events.updated.properties.at.pattern, expected);
  a.equal(
    openapi.components.schemas.Events.properties.created.properties.at.pattern,
    expected,
  );
  a.equal(
    generate(d).jsonSchema.$defs.Events.properties.created.properties.at
      .pattern,
    expected,
  );
});
test("the JSON Schema rejects a leap second just like the profile", () => {
  const ajv = new Ajv({ strict: true });
  formats(ajv);
  const valid = ajv.compile(generate(load("ledger")).jsonSchema);
  const row = load("ledger-items")[0];
  row.events.created.at = "2024-12-31T23:59:60.000Z";
  a.equal(valid(row), false);
});

test("editing an OpenAPI operation never mutates another operation", () => {
  const paths = generate(load("ledger")).openapi.paths;
  const account = paths["/account/{identity}"];
  const entry = paths["/entry/{identity}"];
  account.put.parameters[0].required = false;
  account.put.requestBody.required = false;
  account.get.responses[403].description = "Custom";
  account.parameters[0].schema.pattern = "Custom";
  a.equal(account.delete.parameters[0].required, true);
  a.equal(entry.put.parameters[0].required, true);
  a.equal(paths["/account"].post.requestBody.required, true);
  a.equal(account.put.responses[403].description, "Forbidden");
  a.notEqual(entry.parameters[0].schema.pattern, "Custom");
});
test("all generated artifacts form independent JSON trees", () => {
  const paths = new WeakMap();
  function visit(x, path) {
    if (x === null || typeof x !== "object") return;
    a.equal(
      paths.get(x),
      undefined,
      "Shared node at " + path + " and " + paths.get(x),
    );
    paths.set(x, path);
    for (const [key, child] of Object.entries(x))
      visit(child, path + "/" + key);
  }
  for (const kind of ["cup", "ledger"]) visit(generate(load(kind)), kind);
});
