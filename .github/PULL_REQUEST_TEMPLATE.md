## Summary
<!-- Describe what banks, merchants, region packs, or code changes this PR introduces -->

## Checklist
- [ ] Ran `npm run verify` locally, in `docker compose run --rm sandbox`, or with `sh scripts/sandbox-verify.sh <branch>` (CI runs the same checks)
- [ ] All official third-party logos have source URLs recorded in `extra/sources.json`
- [ ] No IDs from `data/removed.json` were re-added
- [ ] Statement matcher test fixtures updated in `data/fixtures/statements.json` (if adding merchants/aliases)
