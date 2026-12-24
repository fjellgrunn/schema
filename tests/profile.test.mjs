import { strict as a } from "node:assert";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import {
  domain,
  item,
  Invalid,
  identity,
  key,
  parent,
  patch,
  project,
  snapshot,
} from "../dist/index.js";
const load = (s) =>
  JSON.parse(
    readFileSync(new URL("../fixtures/" + s + ".json", import.meta.url)),
  );
for (const v of load("cases"))
  test(v.name, () => {
    const d = load(v.fixture),
      rows = load(v.fixture + "-items");
    if (v.path.length)
      v.path.slice(0, -1).reduce((p, k) => p[k], v.op === "domain" ? d : rows)[
        v.path.at(-1)
      ] = v.value;
    const run = () =>
      v.op === "domain" ? domain(d) : snapshot(domain(d), rows);
    if (v.valid) a.deepEqual(run(), v.op === "domain" ? d : rows);
    else a.throws(run, Invalid);
  });
const d = domain(load("ledger")),
  rows = load("ledger-items"),
  entry = rows[2];
test("typed ordered identity is collision free across delimiters, parents and id types", () => {
  a.equal(
    identity(entry.key),
    '["entry",0,["statement","2026-11"],["account","acct-7"]]',
  );
  a.notEqual(identity(entry.key), identity({ ...entry.key, pk: "0" }));
  a.deepEqual(parent(entry.key), rows[1].key);
  a.equal(parent(rows[0].key), null);
  const special = 'å🦀/"#\\\n';
  a.equal(JSON.parse(identity({ kt: "team", pk: special }))[1], special);
  for (const x of ["\0", "\ud800", "", NaN, Infinity, {}, [], true, null])
    a.throws(() => identity({ kt: "a", pk: x }), Invalid);
  a.throws(() => key(d, { kt: "toString", pk: 0 }), Invalid);
  a.throws(
    () => identity({ kt: "x", pk: 0, loc: [{ kt: "hi", lk: "a", pk: 8 }] }),
    Invalid,
  );
});
test("authorized changes preserve private fields and do not mutate inputs", () => {
  const view = project(d, entry, "summary");
  a.deepEqual(view.fields, { amountMinor: -1250, currency: "USD" });
  a.throws(() => item(d, view), Invalid);
  a.throws(() => project(d, entry, "toString"), Invalid);
  const changed = patch(d, entry, { amountMinor: 0 }, ["amountMinor"]);
  a.equal(changed.category, "books");
  a.equal(changed.amountMinor, 0);
  changed.key.loc[0].lk = "new";
  a.deepEqual(entry, load("ledger-items")[2]);
  for (const value of [
    { key: entry.key },
    { amountMinor: "0" },
    { category: "wrong" },
    {},
  ])
    a.throws(() => patch(d, entry, value, ["amountMinor", "key"]), Invalid);
});
test("timestamps, tombstones and scalar limits", () => {
  const copy = structuredClone(rows[0]);
  copy.events.deleted.at = "2024-02-29T23:59:59.001Z";
  item(d, copy);
  copy.events.updated.at = "0000-01-01T00:00:00.000Z";
  a.throws(() => item(d, copy));
  const shape = load("ledger");
  shape.items.account.fields.label = { type: "boolean", nullable: true };
  for (const label of [true, false, null])
    item(domain(shape), { ...rows[0], label });
  a.throws(() => item(domain(shape), rows[0]));
  a.throws(() => snapshot(d, null));
  a.throws(() => domain(null));
  a.throws(() => item(d, null));
});

test("return normalized integer zero without mutating the input", () => {
  const d = domain(load("ledger"));
  const row = load("ledger-items")[2];
  row.key.pk = -0;
  row.amountMinor = -0;
  a.equal(key(d, row.key).pk, 0);
  a.equal(item(d, row).amountMinor, 0);
  a.equal(
    parent({ kt: "child", pk: "u", loc: [{ kt: "root", lk: -0 }] }).pk,
    0,
  );
  a.equal(row.key.pk, -0);
});
test("patch expects an explicit list of writable names", () => {
  const d = domain(load("ledger"));
  const row = load("ledger-items")[2];
  for (const value of ["categoryX", null, ["category", null]]) {
    a.throws(
      () => patch(d, row, { category: "travel" }, value),
      (e) => e instanceof Invalid && e.code === "PATCH",
    );
  }
});
