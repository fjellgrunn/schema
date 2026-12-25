# Portable schema in TypeScript · @fjell/schema 0.1.0

Different consumers must agree on the complete Item, the smaller view allowed on screen and the fields that may flow back.

## Check the fit

A private type inside one module can often stay a native type. Add a domain when another boundary must enforce it.

A view deliberately omits information. Replacing the full record with a view destroys data even when all visible fields look right.

## Locate the implementation

Start at the root of the checked-out project. Match its revision to the consuming lockfile or the example's edition. The expected entry in the distributed project is `AGENTS.md`. If an older artifact has no guide, compare the version and revision with the [reference checkout](https://github.com/fjellgrunn/schema/tree/b73c7a57dffb9bb2b226257810a33ebb00d64fea). Use the matching guide as an external reference.

Use a checked source revision and its lockfile. A version label alone does not establish registry availability.

## Start with the public surface

`domain`, `key`, `item`, `snapshot`, `project`, `patch`

Validate the domain before processing any Item. Use a named projection for the response. Feed a permitted patch back to the full Item and check the resulting key before storage.

Find the relevant definitions in [the source map](api.md). Inspect [the source example or test](https://github.com/fjellgrunn/schema/blob/b73c7a57dffb9bb2b226257810a33ebb00d64fea/tests/profile.test.mjs) for concrete argument shapes. Confirm imports with the package's own exports. Avoid paths inside an implementation just because an example can reach them from its source checkout.

## Ask for a bounded change

Describe a numeric entry ID, its account owner, an amount and a private note. Read a complete Item, project the allowed fields and edit only the amount.

Keep application policy separate from what a library demonstrates. The public view contains the permitted fields. Applying the permitted edit to the original retains its private note and identity. Confirm the counterexample in [the verification guide](verify.md) before enabling the change.

## Give the agent a starting point

In a project-aware coding tool such as Claude Code, point to the exact installed directory. In ChatGPT, share the contract file, public declarations or cited test, and a small synthetic input. Omit customer data and credentials. Without a runner, ask for a test and label its result as predicted.

> Read the installed @fjell/schema manifest and FJELL_AGENT.json or the attached copies. State the revision and one reason to skip this dependency. Describe a numeric entry ID, its account owner, an amount and a private note. Read a complete Item, project the allowed fields and edit only the amount. First propose a failing check. Submit a patch that supplies an owner or a private field outside the view. The request must fail before any write. Use only synthetic data. Ask before any external write or new service. Separate predictions from tests you actually ran. Return the domain version, permitted field names and comparisons of the full record before and after the edit.

[Read the machine contract](../FJELL_AGENT.json) · [Open the workflow](SKILL.md)
