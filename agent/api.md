# Source map · @fjell/schema 0.1.0

Resolve `@fjell/schema` in the consuming workspace. Check the exact export map, declarations and ESM entry point before generating an import.

## Start here

- [`domain`](https://github.com/fjellgrunn/schema/blob/b73c7a57dffb9bb2b226257810a33ebb00d64fea/src/profile.ts#L119) · declaration
- [`key`](https://github.com/fjellgrunn/schema/blob/b73c7a57dffb9bb2b226257810a33ebb00d64fea/src/profile.ts#L251) · declaration
- [`item`](https://github.com/fjellgrunn/schema/blob/b73c7a57dffb9bb2b226257810a33ebb00d64fea/src/profile.ts#L282) · declaration
- [`snapshot`](https://github.com/fjellgrunn/schema/blob/b73c7a57dffb9bb2b226257810a33ebb00d64fea/src/profile.ts#L321) · declaration
- [`project`](https://github.com/fjellgrunn/schema/blob/b73c7a57dffb9bb2b226257810a33ebb00d64fea/src/profile.ts#L339) · declaration
- [`patch`](https://github.com/fjellgrunn/schema/blob/b73c7a57dffb9bb2b226257810a33ebb00d64fea/src/profile.ts#L356) · declaration

Validate the domain before processing any Item. Use a named projection for the response. Feed a permitted patch back to the full Item and check the resulting key before storage.

Use these anchors to inspect the declarations and the relevant examples in a single revision. A file path is a reference for reading source. It does not grant a supported deep import. Confirm argument and return types before editing the caller.

## Read a check before implementing

- [`typed ordered identity is collision free across delimiters, parents and id types`](https://github.com/fjellgrunn/schema/blob/b73c7a57dffb9bb2b226257810a33ebb00d64fea/tests/profile.test.mjs#L35)
- [`authorized changes preserve private fields and do not mutate inputs`](https://github.com/fjellgrunn/schema/blob/b73c7a57dffb9bb2b226257810a33ebb00d64fea/tests/profile.test.mjs#L53)
- [`timestamps, tombstones and scalar limits`](https://github.com/fjellgrunn/schema/blob/b73c7a57dffb9bb2b226257810a33ebb00d64fea/tests/profile.test.mjs#L71)
- [`return normalized integer zero without mutating the input`](https://github.com/fjellgrunn/schema/blob/b73c7a57dffb9bb2b226257810a33ebb00d64fea/tests/profile.test.mjs#L87)
- [`patch expects an explicit list of writable names`](https://github.com/fjellgrunn/schema/blob/b73c7a57dffb9bb2b226257810a33ebb00d64fea/tests/profile.test.mjs#L100)

The [reference file](https://github.com/fjellgrunn/schema/blob/b73c7a57dffb9bb2b226257810a33ebb00d64fea/tests/profile.test.mjs) comes from `b73c7a57dffb9bb2b226257810a33ebb00d64fea`. Its SHA-256 is `3dca3dc4159c2844adebbe39b63e18c597bd7888c1c9814ed8aa40db6df51082`. Compare the complete file at that commit with the recorded bytes if there is a version discrepancy.

## Catch the wrong result

Submit a patch that supplies an owner or a private field outside the view. The request must fail before any write.

[Run the source checks](verify.md) · [Plan an integration](use.md)
