# @fjell/schema · TypeScript

Defines Item kinds, field types, references and permitted views. Validate complete snapshots, project a subset of fields and apply a declared patch.

[Source release 0.1.0](https://github.com/fjellgrunn/schema/tree/b73c7a57dffb9bb2b226257810a33ebb00d64fea) · [Tests](tests) · [Integration checks](docs/playbooks.md)

## Validate a record and its references

Declare an entry’s ID type, required parent path, fields and reference to a merchant. Validate the full snapshot before import. Return just the permitted fields to a client and use a patch when the client lacks a complete Item.

**Public API** · `domain`, `key`, `item`, `snapshot`, `project`, `patch`

## Install in an application

Use Node.js 22.14+ or 24 with npm. Install this source archive in your application and commit the lockfile.

```sh
npm install --save-exact @fjell/schema@https://codeload.github.com/fjellgrunn/schema/tar.gz/b73c7a57dffb9bb2b226257810a33ebb00d64fea
```

[API reference](https://getfjell.com/schema.html?language=typescript) · [Diagram](https://getfjell.com/diagrams.html?language=typescript#flow-schema) · [Dependencies](https://getfjell.com/architecture.html?language=typescript#part-schema)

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

## Validation order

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
