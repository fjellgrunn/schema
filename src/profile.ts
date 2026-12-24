/** Fjell portability profile 1. JSON inputs must be parsed and size-bounded by the caller. */
export type Id = string | number;
export interface Key {
  kt: string;
  pk: Id;
  loc?: { kt: string; lk: Id }[];
}
export type Scalar = string | number | boolean | null;
export type Field = {
  type: "string" | "boolean" | "integer";
  nullable?: boolean;
  min?: number;
  max?: number;
};
export interface Kind {
  id: "integer" | "string";
  parents: string[];
  fields: Record<string, Field>;
  refs: Record<string, string>;
  views: Record<string, string[]>;
}
export interface Domain {
  format: "fjell.domain/1";
  name: string;
  version: number;
  items: Record<string, Kind>;
}
type At = { at: string };
export interface Snapshot {
  key: Key;
  events: { created: At; updated: At; deleted: { at: string | null } };
  refs?: Record<string, { key: Key }>;
  [name: string]: unknown;
}
export interface Projection {
  format: "fjell.view/1";
  key: Key;
  view: string;
  fields: Record<string, Scalar>;
}
export class Invalid extends Error {
  constructor(
    readonly code:
      "DOMAIN" | "KEY" | "ITEM" | "DUPLICATE" | "MISSING" | "VIEW" | "PATCH",
    readonly path: string,
  ) {
    super(code + " at " + path);
    this.name = "Invalid";
  }
}
type Obj = Record<string, unknown>;
function check(ok: unknown, code: Invalid["code"], path: string): asserts ok {
  if (!ok) throw new Invalid(code, path);
}
function object(v: unknown): v is Obj {
  return (
    v !== null &&
    typeof v === "object" &&
    (Object.getPrototypeOf(v) === Object.prototype ||
      Object.getPrototypeOf(v) === null)
  );
}
function exact(v: unknown, keys: string[]): v is Obj {
  return (
    object(v) &&
    Object.keys(v).length === keys.length &&
    keys.every((k) => Object.hasOwn(v, k))
  );
}
function name(s: unknown): s is string {
  return (
    typeof s === "string" &&
    /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(s) &&
    !Object.hasOwn(Object.prototype, s) &&
    s !== "prototype"
  );
}
function text(s: unknown): s is string {
  return typeof s === "string" && !/[\u0000\ud800-\udfff]/u.test(s);
}
function id(s: unknown): s is Id {
  return (
    Number.isSafeInteger(s) ||
    (text(s) && s.length > 0 && s.length <= 512 && Array.from(s).length <= 256)
  );
}
function integer(s: unknown): s is number {
  return Number.isSafeInteger(s);
}
// Only copy validated JSON trees. Keep booleans and string identifiers distinct.
function canonical<T>(value: T): T {
  if (Array.isArray(value)) return value.map(canonical) as T;
  if (object(value))
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, canonical(v)]),
    ) as T;
  return (Object.is(value, -0) ? 0 : value) as T;
}
function stamp(t: unknown) {
  return (
    typeof t === "string" &&
    /^(?!0000)\d{4}-\d\d-\d\dT[0-2]\d:\d\d:\d\d\.\d{3}Z$/.test(t) &&
    Number.isFinite(Date.parse(t)) &&
    new Date(t).toISOString() === t
  );
}
function names(values: unknown): values is string[] {
  return (
    Array.isArray(values) &&
    Array.from(values).every(name) &&
    new Set(values).size === values.length
  );
}
function source(d: Domain, kt: string): Kind {
  const node = d.items[kt];
  check(name(kt) && Object.hasOwn(d.items, kt) && node, "KEY", "kt");
  return node;
}
export function domain(raw: unknown): Domain {
  check(
    exact(raw, ["format", "name", "version", "items"]) &&
      raw.format === "fjell.domain/1" &&
      name(raw.name) &&
      integer(raw.version) &&
      raw.version > 0 &&
      object(raw.items) &&
      Object.keys(raw.items).length,
    "DOMAIN",
    "root",
  );
  const types = raw.items;
  for (const [k, v] of Object.entries(types)) {
    check(
      name(k) &&
        exact(v, ["id", "parents", "fields", "refs", "views"]) &&
        (v.id === "integer" || v.id === "string") &&
        names(v.parents) &&
        v.parents.length <= 5 &&
        !v.parents.includes(k) &&
        object(v.fields) &&
        object(v.refs) &&
        object(v.views),
      "DOMAIN",
      "items",
    );
    for (const [key, field] of Object.entries(v.fields)) {
      const p = k + ".fields";
      check(
        name(key) &&
          !["key", "events", "aggs", "refs"].includes(key) &&
          object(field) &&
          Object.hasOwn(field, "type") &&
          Object.keys(field).every((x) =>
            ["type", "min", "max", "nullable"].includes(x),
          ),
        "DOMAIN",
        p,
      );
      check(
        field.type === "integer" ||
          field.type === "string" ||
          field.type === "boolean",
        "DOMAIN",
        p,
      );
      check(
        !Object.hasOwn(field, "nullable") ||
          typeof field.nullable === "boolean",
        "DOMAIN",
        p,
      );
      for (const bound of ["min", "max"])
        check(
          !Object.hasOwn(field, bound) ||
            (field.type === "integer" && integer(field[bound])),
          "DOMAIN",
          p,
        );
      check(
        !integer(field.min) || !integer(field.max) || field.min <= field.max,
        "DOMAIN",
        p,
      );
    }
    for (const [label, target] of Object.entries(v.refs))
      check(
        name(label) && name(target) && Object.hasOwn(types, target),
        "DOMAIN",
        k + ".refs",
      );
    const fieldMap = v.fields;
    for (const [view, fields] of Object.entries(v.views))
      check(
        name(view) &&
          names(fields) &&
          fields.every((f) => Object.hasOwn(fieldMap, f)),
        "DOMAIN",
        k + ".views",
      );
  }
  const d = raw as unknown as Domain;
  for (const [k, v] of Object.entries(d.items)) {
    v.parents.forEach((label, i) => {
      check(
        Object.hasOwn(types, label) &&
          JSON.stringify(d.items[label]?.parents) ===
            JSON.stringify(v.parents.slice(i + 1)),
        "DOMAIN",
        k + ".parents",
      );
    });
  }
  return canonical(d);
}
/** Canonical token. Validate the route type with key() before indexing a domain. */
export function identity(v: unknown): string {
  check(
    object(v) &&
      exact(v, Object.hasOwn(v, "loc") ? ["kt", "pk", "loc"] : ["kt", "pk"]) &&
      name(v.kt) &&
      id(v.pk),
    "KEY",
    "key",
  );
  const locations = Object.hasOwn(v, "loc") ? v.loc : [];
  check(
    Array.isArray(locations) &&
      locations.length <= 5 &&
      (!Object.hasOwn(v, "loc") || locations.length > 0),
    "KEY",
    "loc",
  );
  const out: unknown[] = [v.kt, v.pk];
  for (const x of locations) {
    check(exact(x, ["kt", "lk"]) && name(x.kt) && id(x.lk), "KEY", "loc");
    out.push([x.kt, x.lk]);
  }
  return JSON.stringify(out);
}
export function parent(key: Key): Key | null {
  identity(key);
  const [first, ...rest] = key.loc ?? [];
  return first
    ? canonical({
        kt: first.kt,
        pk: first.lk,
        ...(rest.length ? { loc: rest } : {}),
      })
    : null;
}
export function key(d: Domain, v: unknown): Key {
  identity(v);
  const k = v as Key,
    kind = source(d, k.kt),
    path = k.loc ?? [];
  check(
    (kind.id === "integer") === integer(k.pk) &&
      kind.parents.length === path.length,
    "KEY",
    k.kt,
  );
  path.forEach((l, i) =>
    check(
      kind.parents[i] === l.kt &&
        (source(d, l.kt).id === "integer") === integer(l.lk),
      "KEY",
      k.kt + ".loc." + i,
    ),
  );
  return canonical(k);
}
function scalar(field: Field, value: unknown) {
  if (value === null) return field.nullable === true;
  if (field.type === "integer")
    return (
      integer(value) &&
      value >= (field.min ?? Number.MIN_SAFE_INTEGER) &&
      value <= (field.max ?? Number.MAX_SAFE_INTEGER)
    );
  return field.type === "boolean" ? typeof value === "boolean" : text(value);
}
export function item(d: Domain, v: unknown): Snapshot {
  check(object(v), "ITEM", "item");
  const k = key(d, v.key),
    def = source(d, k.kt),
    labels = Object.keys(def.refs);
  check(
    exact(v, [
      "key",
      "events",
      ...Object.keys(def.fields),
      ...(labels.length ? ["refs"] : []),
    ]),
    "ITEM",
    k.kt,
  );
  check(exact(v.events, ["created", "updated", "deleted"]), "ITEM", "events");
  for (const [tag, event] of Object.entries(v.events))
    check(
      exact(event, ["at"]) &&
        ((tag === "deleted" && event.at === null) || stamp(event.at)),
      "ITEM",
      "events." + tag,
    );
  for (const [f, rule] of Object.entries(def.fields))
    check(scalar(rule, v[f]), "ITEM", k.kt + "." + f);
  if (labels.length) {
    check(exact(v.refs, labels), "ITEM", "refs");
    for (const label of labels) {
      const ref = v.refs[label];
      check(
        exact(ref, ["key"]) && key(d, ref.key).kt === def.refs[label],
        "ITEM",
        "refs." + label,
      );
    }
  }
  return canonical(v) as Snapshot;
}
/** Closed-world checks are explicit. Use item() for individually authorized rows. */
export function snapshot(d: Domain, raw: unknown): Snapshot[] {
  check(Array.isArray(raw), "ITEM", "items");
  const tokens = new Set<string>();
  const rows = Array.from(raw, (v) => {
    const row = item(d, v),
      token = identity(row.key);
    check(!tokens.has(token), "DUPLICATE", row.key.kt);
    tokens.add(token);
    return row;
  });
  for (const row of rows) {
    const owner = parent(row.key);
    if (owner) check(tokens.has(identity(owner)), "MISSING", "parent");
    for (const ref of Object.values(row.refs ?? {}))
      check(tokens.has(identity(ref.key)), "MISSING", "ref");
  }
  return rows;
}
export function project(d: Domain, raw: unknown, view: string): Projection {
  const row = item(d, raw),
    kind = source(d, row.key.kt);
  const fields = kind.views[view];
  check(
    name(view) && Object.hasOwn(kind.views, view) && fields,
    "VIEW",
    "view",
  );
  return {
    format: "fjell.view/1",
    key: row.key,
    view,
    fields: Object.fromEntries(fields.map((k) => [k, row[k] as Scalar])),
  };
}
/** Caller supplies already-authorized field names. Does not grant access or save a record. */
export function patch(
  d: Domain,
  raw: unknown,
  changes: unknown,
  writable: readonly string[],
): Snapshot {
  const row = item(d, raw),
    kind = source(d, row.key.kt);
  check(
    Array.isArray(writable) &&
      Array.from(writable).every(name) &&
      object(changes) &&
      Object.keys(changes).length > 0 &&
      Object.keys(changes).every(
        (k) => Object.hasOwn(kind.fields, k) && writable.includes(k),
      ),
    "PATCH",
    "fields",
  );
  return item(d, { ...row, ...changes });
}
