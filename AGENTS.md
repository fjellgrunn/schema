# Using @fjell/schema 0.1.0 with an agent

Different consumers must agree on the complete Item, the smaller view allowed on screen and the fields that may flow back.

**Read first.** Open [FJELL_AGENT.json](FJELL_AGENT.json) beside this file. Check `distribution` against the application before selecting `domain`, `key`, `item`, `snapshot`, `project`, `patch`. Use a checked source revision and its lockfile. A version label alone does not establish registry availability.

Validate the domain before processing any Item. Use a named projection for the response. Feed a permitted patch back to the full Item and check the resulting key before storage.

**Skip it when appropriate.** A private type inside one module can often stay a native type. Add a domain when another boundary must enforce it.

**First test.** Submit a patch that supplies an owner or a private field outside the view. The request must fail before any write.

Choose the [API references](agent/api.md), [integration guide](agent/use.md), [verification steps](agent/verify.md) or [task instructions](agent/SKILL.md). Use the source instructions only in a matching checkout. This guidance grants no access or permission to change a service.

---

## Working in the source repository

The following project notes apply to the source checkout. Some commands and links refer to tests or tools omitted from installed packages. Check the cited revision before comparing results.

# Working on schema

Validate typed domains, ordered identities, references and complete snapshots. This is a source release. Read the [README](README.md) and
[playbook](docs/playbooks.md). Use only local synthetic data for checks.
A projection is insufficient for a replacement. Preserve typed IDs, including
zero, immediate-parent-first containment and independent references. Never
silently fill in missing fields or treat an unsupported guarantee as available.

## Before opening a change

1. Add a failing example and describe the expected observable behavior.
2. For wire changes, update the [specification](https://github.com/fjellgrunn/specification)
   and the [shared conformance suite](https://github.com/fjellgrunn/conformance).
   Apply equivalent tests to each implementation. Keep prior fixtures versioned.
3. Run the commands below from a clean checkout. Record failures, skips and
   environment differences. Never publish as a side effect of testing.

```sh
npm ci && npm test && npm run example && npm pack --dry-run
```
