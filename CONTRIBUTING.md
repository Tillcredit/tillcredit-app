# Contributing to tillcredit-app

TillCredit has three repos: [contracts](https://github.com/Tillcredit/tillcredit-contracts),
this app, and the [indexer](https://github.com/Tillcredit/tillcredit-indexer). The contract
spec (`docs/SPEC.md` in the contracts repo) defines every call that the SDK wraps.

## Finding work

- Issues are labelled `app` (Next.js UI) or `sdk` (`packages/sdk`), plus `complexity: low`,
  `complexity: medium` or `complexity: high`. Issues labelled `good first issue` are a good
  place to start.
- Comment on the issue before you start.

## Setup

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm dev
```

## Rules

- **Before pushing:** run `pnpm typecheck && pnpm lint && pnpm test`. Lint runs with
  `--max-warnings 0`.
- **Commits:** use [Conventional Commits](https://www.conventionalcommits.org/), with one logical
  change per commit, for example `feat(web): show lot settlement progress`.
- **Contract access goes through the SDK.** Pages never build XDR themselves. New contract
  functions get a typed method in `packages/sdk/src/<contract>.ts` with a test.
- **Amounts** are `bigint` base units (7 decimals). Convert only with `toUnits` and `fromUnits`.
  Never use `number` for money.
- **Errors:** show `ContractError.message` (plain language), not raw codes.
- **Config** comes from `NEXT_PUBLIC_*` variables validated in `apps/web/src/lib/env.ts`. Don't
  hard-code contract ids.
- **No secrets** in the app. It is a static site, and all signing happens in the user's wallet.
- **Accessibility:** use labelled inputs and buttons with clear text. Check keyboard navigation.

## Pull requests

Include screenshots for UI changes and link the issue. `main` is protected, so a PR needs
green CI and one approval.
