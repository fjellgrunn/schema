# Fjell Schema playbook · TypeScript

1. Choose one ID type per kind. An entry belongs to a statement. The merchant it references has a separate identity. Put the statement in the entry’s key and the merchant in a reference field.
2. Load `fixtures/ledger.json`, then its complete Items. Project entry zero into
   `summary`. Confirm that the category is absent and a full replacement fails.
3. Reverse the two locations or remove a merchant in a disposable copy. Reject
   the result before any write. Correct the mapping instead of dropping rows.
4. Before adopting generated artifacts, compile them, review route permissions
   and test keys at both storage boundaries. Use the reference generator in
   [schema](https://github.com/fjellgrunn/schema) for all languages.

## Verify in a clean checkout

```sh
npm ci && npm test && npm run example && npm pack --dry-run
```

Record the revision and versions used. Keep real customer records and connection
strings out of reports. When the expected behavior changes, add a small failing
fixture to [Conformance](https://github.com/fjellgrunn/conformance) and name the affected guarantee.
