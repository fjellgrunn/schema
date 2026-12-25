[![Fjell Schema · TypeScript. Describe a portable Item.](https://raw.githubusercontent.com/fjellgrunn/.github/852d51c72c2be6148576036a765d66b113c54f45/art/schema.jpg)](https://getfjell.com/schema.html?language=typescript)

[Field guide](https://getfjell.com/schema.html?language=typescript) · [Diagram](https://getfjell.com/diagrams.html?language=typescript#flow-schema) · [Connections](https://getfjell.com/architecture.html?language=typescript#part-schema) · [Playbook](https://github.com/fjellgrunn/schema/blob/b73c7a57dffb9bb2b226257810a33ebb00d64fea/docs/playbooks.md) · [For agents](https://getfjell.com/agents.html)

# Fjell Schema · TypeScript

> Describe what a complete record must contain. Try a missing required field and a reference to an independent record.

Define an Item once. Validate its exact wire shape, local identifier type,
owner chain, independent references and permitted views. The same domain and
acceptance cases run natively in TypeScript, Python and Rust.

**Source release 0.1.0** · [Specification](https://github.com/fjellgrunn/specification) · [Conformance](https://github.com/fjellgrunn/conformance) · [Playbook](docs/playbooks.md) · [Agent guide](AGENTS.md) · [Rust](https://github.com/fjellgrunn/rust-schema) · [Python](https://github.com/fjellgrunn/python-schema)

## Run locally

Node 22.14+ or 24 with npm.  Run at the repository root.

```sh
npm ci && npm test && npm run example && npm pack --dry-run
```

```ts
import {domain, snapshot, project, patch} from "@fjell/schema";
const d = domain(profile);
const rows = snapshot(d, records);
const entry = rows[2]!;
const card = project(d, entry, "summary");
const changed = patch(d, entry, {category: "rail"}, ["category"]);
```

The example uses [these entries](fixtures/ledger-items.json). A local checkout
can import `./dist/index.js` after `npm run build`.

## Which check belongs where?

| Boundary | Function | Guarantee |
| --- | --- | --- |
| Loading configuration | `domain` | Names, integer bounds, ancestor order, references and view declarations agree |
| Reading a single authorized record | `item` | Complete event and data fields, exact key and reference shapes |
| Importing a complete snapshot | `snapshot` | Every parent and referenced key exists, with no duplicate identities |
| Display | `project` | Only the selected scalar fields and typed identity are returned |
| Editing | `patch` | Revalidates an explicit field allow-list against a full record |

`identity` encodes a key as compact JSON. `parent` drops the local key and
promotes the first location. Call `key` with a validated domain to enforce the
route's declared ID type. Pass the same unchanged validated domain to each
operation. Always parse bounded JSON and reject duplicate object members before
validation. A partial page cannot prove snapshot closure.

Authorization, lifecycle policies, uniqueness of a business attribute, view
freshness and write concurrency remain application decisions. A valid reference
identifies a target. Access must be checked separately on every traversal.
This opt-in subset of Fjell 5 uses required scalar fields and key-only
references. It deliberately rejects populated relationships and unknown fields.
See [Cup](fixtures/cup.json), [Ledger](fixtures/ledger.json) and the
[shared positive and negative cases](fixtures/cases.json).

## Generate artifacts for every language

```sh
node examples/generate.mjs fixtures/cup.json new-output
# Requires local Docker, Cargo and Python 3. Runs in an isolated PostgreSQL 17 container.
bash tests/check-generated.sh
```

`generate(profile)` returns a JSON Schema 2020-12 for individual Items, an
OpenAPI 3.1 draft for conditional CRUD, a GraphQL read schema, PostgreSQL DDL,
a column mapping, TypeScript, Python and Rust bindings, reference edges, cache
partition guidance and a playbook. The generator does no I/O. The example
creates a fresh directory and refuses to replace an existing one.

Review the mapping on every schema change. Generated SQL creates new tables,
uses composite keys in location order and defers foreign keys until commit.
Apply only to a new disposable catalog. It provides no migration or rollback
for an existing database. The runtime remains responsible for validation
including required nullable fields, timestamps inside JSON, closure and
identity. Python tuple annotations describe fixed positions after decoding a
location list to a tuple. Rust tag values still need the runtime check.
Implement GraphQL scalars and authorized resolvers, path identity checks,
server-owned events and ETags before exposing endpoints.

The synthetic Cup and Ledger records are adapted from [example-team](https://github.com/fjellgrunn/example-team/tree/785acd728d555d5a5e91841f5bb22b3ba64e72cc/fixtures) under Apache-2.0.
