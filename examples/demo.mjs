import { readFileSync } from "node:fs";
import { domain, generate, snapshot, project } from "../dist/index.js";
const read = (name) =>
  JSON.parse(
    readFileSync(new URL("../fixtures/" + name + ".json", import.meta.url)),
  );
const d = domain(read("ledger"));
const rows = snapshot(d, read("ledger-items"));
const output = generate(d);
console.log(
  JSON.stringify(
    {
      view: project(d, rows[2], "summary"),
      entryTable: output.mapping.entry,
      artifacts: Object.keys(output),
    },
    null,
    2,
  ),
);
