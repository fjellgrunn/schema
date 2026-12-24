/** Generate reviewable artifacts. Never opens a connection or writes a file. */
import { domain } from "./profile.js";
const names = (o) => Object.keys(o).sort();
const typed = (values, fn) => Object.fromEntries(values.map((k) => [k, fn(k)]));
const obj = (properties) => ({
    type: "object",
    additionalProperties: false,
    properties,
    required: names(properties),
});
const local = (k) => ({ $ref: "#/$defs/" + k });
const component = (k) => ({ $ref: "#/components/schemas/" + k });
const instant = () => ({
    type: "string",
    format: "date-time",
    pattern: "^(?!0000)[0-9]{4}-[0-9]{2}-[0-9]{2}T(?:[01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]\\.[0-9]{3}Z$",
});
function scalar(f, id = false) {
    const x = { type: f.nullable ? [f.type, "null"] : f.type };
    if (f.type === "integer") {
        x.minimum = f.min ?? Number.MIN_SAFE_INTEGER;
        x.maximum = f.max ?? Number.MAX_SAFE_INTEGER;
    }
    if (f.type === "string") {
        x.pattern = "^[^\\u0000]*$";
        if (id) {
            x.minLength = 1;
            x.maxLength = 256;
        }
    }
    return x;
}
const itemName = (k) => "Item_" + k, keyName = (k) => "Key_" + k;
const viewName = (k, v) => "View_" + k.length + "_" + k + "_" + v;
function definitions(d, ref) {
    const out = {
        Events: obj({
            created: obj({ at: instant() }),
            updated: obj({ at: instant() }),
            deleted: obj({ at: { anyOf: [instant(), { type: "null" }] } }),
        }),
    };
    const id = (k) => scalar({ type: d.items[k].id }, true);
    for (const k of names(d.items)) {
        const s = d.items[k], p = s.parents.length, key = ref(keyName(k));
        const loc = p
            ? {
                loc: {
                    type: "array",
                    prefixItems: s.parents.map((x) => obj({ kt: { const: x }, lk: id(x) })),
                    minItems: p,
                    maxItems: p,
                    items: false,
                },
            }
            : {};
        out[keyName(k)] = obj({ kt: { const: k }, pk: id(k), ...loc });
        const fields = typed(names(s.fields), (f) => scalar(s.fields[f]));
        const refs = names(s.refs).length
            ? {
                refs: obj(typed(names(s.refs), (r) => obj({ key: ref(keyName(s.refs[r])) }))),
            }
            : {};
        out[itemName(k)] = obj({ key, events: ref("Events"), ...fields, ...refs });
        for (const v of names(s.views))
            out[viewName(k, v)] = obj({
                format: { const: "fjell.view/1" },
                view: { const: v },
                key: ref(keyName(k)),
                fields: obj(typed(s.views[v], (f) => scalar(s.fields[f]))),
            });
    }
    return out;
}
function rest(d) {
    const paths = {};
    const selector = () => ({
        in: "path",
        name: "identity",
        required: true,
        description: "Unpadded base64url of the UTF-8 identity token. Validate the decoded key against this route.",
        schema: { type: "string", pattern: "^[A-Za-z0-9_-]+$" },
    });
    const precondition = () => ({
        in: "header",
        name: "If-Match",
        required: true,
        description: "Strong ETag from the last complete read",
        schema: { type: "string" },
    });
    const json = (name) => ({
        "application/json": { schema: component(name) },
    });
    const success = (name) => ({
        description: "Complete snapshot",
        content: json(name),
        headers: { ETag: { required: true, schema: { type: "string" } } },
    });
    const errors = () => ({
        400: { description: "Invalid input" },
        403: { description: "Forbidden" },
        404: { description: "Missing or unavailable" },
    });
    for (const k of names(d.items)) {
        const body = () => ({ required: true, content: json(itemName(k)) });
        const collection = "/" + k, path = collection + "/{identity}";
        paths[collection] = {
            post: {
                operationId: "create_" + k,
                requestBody: body(),
                responses: {
                    201: success(itemName(k)),
                    ...errors(),
                    409: { description: "Already exists" },
                },
            },
        };
        paths[path] = {
            parameters: [selector()],
            get: {
                operationId: "get_" + k,
                responses: { 200: success(itemName(k)), ...errors() },
            },
            put: {
                description: "Require equal route and body keys. Replace mutable fields only.",
                operationId: "replace_" + k,
                parameters: [precondition()],
                requestBody: body(),
                responses: {
                    200: success(itemName(k)),
                    ...errors(),
                    412: { description: "Revision changed" },
                },
            },
            delete: {
                operationId: "delete_" + k,
                parameters: [precondition()],
                responses: {
                    204: { description: "Deleted" },
                    ...errors(),
                    412: { description: "Revision changed" },
                },
            },
        };
        for (const v of names(d.items[k].views))
            paths[path + "/views/" + v] = {
                parameters: [selector()],
                get: {
                    operationId: "read_" + viewName(k, v),
                    responses: {
                        200: {
                            description: "Read-only projection",
                            content: json(viewName(k, v)),
                        },
                        ...errors(),
                    },
                },
            };
    }
    return {
        openapi: "3.1.0",
        info: { title: d.name, version: String(d.version) },
        paths,
        components: { schemas: definitions(d, component) },
    };
}
function graphql(d) {
    const types = [
        '"Signed integer within the JSON safe range. Use a custom scalar, never GraphQL Int."',
        "scalar SafeInt",
        "scalar Instant",
        "type Change { at: Instant! }",
        "type Deleted { at: Instant }",
        "type Events { created: Change!, updated: Change!, deleted: Deleted! }",
    ];
    const roots = [];
    const field = (f) => ({ string: "String", boolean: "Boolean", integer: "SafeInt" })[f.type] +
        (f.nullable ? "" : "!");
    for (const k of names(d.items)) {
        const s = d.items[k], K = keyName(k), T = itemName(k);
        const id = (x) => field({ type: d.items[x].id });
        const args = [
            "pk: " + id(k),
            ...s.parents.map((x, i) => "owner" + i + ": " + id(x)),
        ];
        const loc = s.parents.length ? " loc: [Location_" + k + "!]!" : "";
        if (loc)
            types.push("type Location_" + k + " { kt: String!, lk: LocalId! }");
        types.push("type " + K + " { kt: String! pk: " + id(k) + loc + " }", "type Ref_" + k + " { key: " + K + "! }");
        const refs = names(s.refs), fields = names(s.fields).map((f) => f + ": " + field(s.fields[f]));
        if (refs.length) {
            types.push("type Refs_" +
                k +
                " { " +
                refs.map((r) => r + ": Ref_" + s.refs[r] + "!").join(" ") +
                " }");
            fields.push("refs: Refs_" + k + "!");
        }
        types.push("type " +
            T +
            " { key: " +
            K +
            "! events: Events! " +
            fields.join(" ") +
            " }");
        roots.push("  get_" + k + "(" + args.join(", ") + "): " + T);
    }
    return [
        ...types,
        '"String or SafeInt as bound by kt in the profile."',
        "scalar LocalId",
        "type Query {",
        ...roots,
        "}",
        "",
    ].join("\n");
}
function bindings(d) {
    const ts = [
        "export interface Events {created:{at:string};updated:{at:string};deleted:{at:string|null}}",
    ];
    const py = [
        "from typing import Literal, TypedDict",
        'At = TypedDict("At", {"at": str})',
        'Tombstone = TypedDict("Tombstone", {"at": str | None})',
        'Events = TypedDict("Events", {"created": At, "updated": At, "deleted": Tombstone})',
    ];
    const rs = [
        "use serde::{Serialize, Deserialize};",
        "// Null is a value. A missing member is an incomplete snapshot.",
        "fn required_nullable<'de, D: serde::Deserializer<'de>, T: Deserialize<'de>>(d: D) -> Result<Option<T>, D::Error> {",
        "    Option::<T>::deserialize(d)",
        "}",
    ];
    function emit(n, props) {
        const entries = Object.entries(props);
        ts.push("export type " +
            n +
            " = {" +
            entries.map(([k, t]) => JSON.stringify(k) + ":" + t[0]).join(";") +
            "};");
        py.push(n +
            ' = TypedDict("' +
            n +
            '", {' +
            entries.map(([k, t]) => JSON.stringify(k) + ": " + t[1]).join(", ") +
            "})");
        rs.push("#[allow(non_camel_case_types, non_snake_case)]", "#[derive(Clone, Debug, Serialize, Deserialize)]", "#[serde(deny_unknown_fields)]", "pub struct " + n + " {", ...entries.map(([k, t]) => '  #[serde(rename = "' +
            k +
            '"' +
            (t[2].startsWith("Option<")
                ? ', deserialize_with = "required_nullable"'
                : "") +
            ")] pub field_" +
            k +
            ": " +
            t[2] +
            ","), "}");
    }
    const strings = ["string", "str", "String"];
    function simple(f) {
        const t = f.type === "integer"
            ? ["number", "int", "i64"]
            : f.type === "boolean"
                ? ["boolean", "bool", "bool"]
                : strings;
        return f.nullable
            ? [t[0] + " | null", t[1] + " | None", "Option<" + t[2] + ">"]
            : t;
    }
    const literal = (k) => [
        JSON.stringify(k),
        "Literal[" + JSON.stringify(k) + "]",
        "String",
    ];
    const link = (n) => [n, n, n];
    const id = (x) => simple({ type: d.items[x].id });
    const before = [ts.length, py.length];
    emit("At", { at: strings });
    emit("Tombstone", { at: simple({ type: "string", nullable: true }) });
    emit("Events", {
        created: link("At"),
        updated: link("At"),
        deleted: link("Tombstone"),
    });
    ts.splice(before[0]);
    py.splice(before[1]);
    const all = names(d.items);
    for (const k of all) {
        const s = d.items[k];
        const props = { kt: literal(k), pk: id(k) };
        const slots = s.parents.map((p, i) => {
            const n = "Location_" + k + "_" + i;
            emit(n, { kt: literal(p), lk: id(p) });
            return n;
        });
        if (slots.length)
            props.loc = [
                "[" + slots.join(",") + "]",
                "tuple[" + slots.join(", ") + "]",
                "(" + slots.join(",") + ",)",
            ];
        emit(keyName(k), props);
        emit("Ref_" + k, { key: link(keyName(k)) });
    }
    for (const k of all) {
        const s = d.items[k];
        const props = {
            key: link(keyName(k)),
            events: link("Events"),
            ...typed(names(s.fields), (f) => simple(s.fields[f])),
        };
        if (names(s.refs).length) {
            emit("Refs_" + k, typed(names(s.refs), (r) => link("Ref_" + s.refs[r])));
            props.refs = link("Refs_" + k);
        }
        emit(itemName(k), props);
    }
    return {
        typescript: ts.join("\n") + "\n",
        python: py.join("\n") + "\n",
        rust: rs.join("\n") + "\n",
    };
}
// PostgreSQL folds unquoted identifiers and truncates them after 63 bytes.
// Keep long names in the mapping; never silently truncate a user name.
const dbName = (prefix, name, i) => prefix + (name.length <= 56 ? name : "_" + i);
function sql(d) {
    const kinds = names(d.items);
    const tables = typed(kinds, (k) => dbName("fj_", k, kinds.indexOf(k)));
    const quote = (x) => '"' + x + '"';
    const deferred = [], statements = [];
    const lines = (xs) => xs.map(quote).join(", ");
    const mapping = {};
    for (const k of kinds) {
        const s = d.items[k], table = quote(tables[k]), columns = [];
        function column(n, f, isId = false) {
            const x = quote(n), type = {
                integer: "bigint",
                string: 'text COLLATE "C"',
                boolean: "boolean",
            }[f.type];
            const constraint = f.type === "integer"
                ? " CHECK (" +
                    x +
                    " BETWEEN " +
                    (f.min ?? Number.MIN_SAFE_INTEGER) +
                    " AND " +
                    (f.max ?? Number.MAX_SAFE_INTEGER) +
                    ")"
                : isId
                    ? " CHECK (char_length(" + x + ") BETWEEN 1 AND 256)"
                    : "";
            columns.push(x + " " + type + (f.nullable ? "" : " NOT NULL") + constraint);
            return n;
        }
        function keyCols(def, prefix) {
            return [
                column(prefix + "pk", { type: def.id }, true),
                ...def.parents.map((p, i) => column(prefix + "owner" + i, { type: d.items[p].id }, true)),
            ];
        }
        function foreign(keys, dest) {
            deferred.push("ALTER TABLE " +
                table +
                " ADD FOREIGN KEY (" +
                lines(keys) +
                ") REFERENCES " +
                quote(tables[dest]) +
                " DEFERRABLE INITIALLY DEFERRED;");
        }
        const pk = keyCols(s, "");
        if (s.parents.length)
            foreign(pk.slice(1), s.parents[0]);
        const fields = typed(names(s.fields), (f) => column(dbName("f_", f, names(s.fields).indexOf(f)), s.fields[f]));
        const refs = typed(names(s.refs), (r) => {
            const target = s.refs[r], cols = keyCols(d.items[target], "r" + names(s.refs).indexOf(r) + "_");
            foreign(cols, target);
            return cols;
        });
        columns.push('"events" jsonb NOT NULL', "PRIMARY KEY (" + lines(pk) + ")");
        statements.push("CREATE TABLE " + table + " (\n  " + columns.join(",\n  ") + "\n);");
        mapping[k] = { table: tables[k], key: pk, fields, refs };
    }
    return {
        postgres: ["BEGIN;", ...statements, ...deferred, "COMMIT;", ""].join("\n"),
        mapping,
    };
}
export function generate(raw) {
    const d = domain(raw), types = names(d.items);
    const jsonSchema = {
        $schema: "https://json-schema.org/draft/2020-12/schema",
        $defs: definitions(d, local),
        oneOf: types.map((x) => local(itemName(x))),
    };
    const graph = typed(types, (k) => ({
        owner: d.items[k].parents[0] ?? null,
        refs: d.items[k].refs,
    }));
    const cache = typed(types, (k) => ({
        key: [k, ...d.items[k].parents].map((kt) => ({ kt, id: d.items[kt].id })),
        views: names(d.items[k].views),
        partitionBy: ["authorization", "identity", "view", "revision"],
    }));
    const playbook = [
        "# " + d.name + " v" + d.version,
        "",
        "Validate with the matching runtime before encoding. Require authorization for every traversed key. Compare closed snapshots and application-specific facts after a transfer. Never use a view as a replacement.",
        "",
        ...types.map((k) => "- " +
            k +
            " (" +
            d.items[k].id +
            "): " +
            (d.items[k].parents.join(" → ") || "primary") +
            ". References: " +
            (names(d.items[k].refs).join(", ") || "none") +
            "."),
    ].join("\n") + "\n";
    return {
        jsonSchema,
        openapi: rest(d),
        graphql: graphql(d),
        ...sql(d),
        ...bindings(d),
        graph,
        cache,
        playbook,
    };
}
