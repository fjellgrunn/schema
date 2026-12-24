import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { generate } from "../dist/index.js";
const [file, dir] = process.argv.slice(2);
if (!file || !dir)
  throw Error(
    "Usage: node examples/generate.mjs profile.json new-output-directory",
  );
const out = generate(JSON.parse(readFileSync(file, "utf8")));
mkdirSync(dir);
for (const [format, value] of Object.entries(out)) {
  const ext =
    {
      typescript: "ts",
      rust: "rs",
      python: "py",
      postgres: "sql",
      graphql: "graphql",
      playbook: "md",
    }[format] ?? "json";
  writeFileSync(
    dir + "/" + format + "." + ext,
    typeof value === "string" ? value : JSON.stringify(value, null, 2) + "\n",
    { flag: "wx" },
  );
}
