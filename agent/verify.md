# Verify @fjell/schema 0.1.0

## Reproduce from source

[Baseline 0.1.0 at b73c7a57dffb](https://github.com/fjellgrunn/schema/tree/b73c7a57dffb9bb2b226257810a33ebb00d64fea) · [Evidence file](https://github.com/fjellgrunn/schema/blob/b73c7a57dffb9bb2b226257810a33ebb00d64fea/tests/profile.test.mjs)

Run source checks only from a clean, trusted checkout. An installed package may omit the test suite. Read the test file, fixtures, hooks and service requirements before running any commands. Installation may download dependencies and execute project build steps.

Use a clean source checkout with Node.js 22.14+ or 24. Review the scripts and lockfile first.

```sh
npm ci
npm test
```

## Test the consumer separately

The following is a proposed application exercise. The linked source check covers one part of the problem. It cannot certify the consuming application.

1. Describe a numeric entry ID, its account owner, an amount and a private note. Read a complete Item, project the allowed fields and edit only the amount.
2. **Observe success.** The public view contains the permitted fields. Applying the permitted edit to the original retains its private note and identity.
3. **Break one assumption.** Submit a patch that supplies an owner or a private field outside the view. The request must fail before any write.
4. **Check the boundary.** A view deliberately omits information. Replacing the full record with a view destroys data even when all visible fields look right.

Start with an assertion that fails for the intended reason. A missing tool, permission failure or skipped case cannot serve as that failure. Restore the correct implementation, repeat both checks and keep the failing fixture in the suite.

## Handoff

Return the domain version, permitted field names and comparisons of the full record before and after the edit.

Record the revision, runtime, command, exit status and skipped services. Separate the observed baseline, the observed application result and what remains unverified. Stop when the version or surface differs from the one reviewed. Request an updated source reference before proceeding.

[Integration](use.md) · [Machine contract](../FJELL_AGENT.json)
