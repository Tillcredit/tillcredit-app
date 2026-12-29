# Notes for coding agents

Read [CONTRIBUTING.md](CONTRIBUTING.md) first; its rules apply to everyone. The contracts' behaviour is defined
in `docs/SPEC.md` of tillcredit-contracts.

- `packages/sdk` is the only code that talks to the contracts or the indexer. `apps/web` is a static Next.js export.
- Functions added by a newer contract version go through `readSince`, so the app keeps working on older contracts.
- Balances and debts are read from the chain. The indexer is optional: every page must still work without it.
- Every contract error needs a plain-language message in `packages/sdk/src/errors.ts`.
- Farmer-facing texts live in `apps/web/src/lib/lang.ts`, in every language listed there.
- Browser tests run on the built site: `pnpm --filter @tillcredit/web build`, then `pnpm --filter @tillcredit/web e2e`.
- The person who opens the pull request must understand and have tested every line in it.
