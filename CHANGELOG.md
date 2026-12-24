# Changelog

## v0.2.0 (2026-12-24)

### Added

- **Credit history page** (`/record?address=`): any lender can check a farmer's record, with no
  wallet.
- Farmers can repay early, and collect a harvest payout that could not be delivered.
- A notice on every page while the pool is paused, saying what still works.
- Browser tests on the built site, run in CI: every main page must render with the network down.
- SDK: `repay`, `creditRecord`, `held`, `claim`, `paused`, and messages for every new error code.

### Changed

- The buyer pays exactly the total shown on screen. If the lot changed, nothing is charged.
- Lot pages show the levy fixed for that lot, not today's setting.
- `payLot` in the SDK needs the expected total.

## v0.1.0 (2026-12-07)

First release: one page per role, and `@tillcredit/sdk`.
