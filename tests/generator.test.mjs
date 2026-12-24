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
