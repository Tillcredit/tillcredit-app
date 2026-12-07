# Security Policy

## Status

TillCredit runs on **Stellar testnet** with a valueless test asset (TUSDC). The contracts are
**unaudited**. The app is a static site that never holds keys: every transaction is signed in
the user's Freighter wallet.

## Reporting a vulnerability

Please **do not open a public issue**. Report privately through
[GitHub Security Advisories](https://github.com/Tillcredit/tillcredit-app/security/advisories/new),
with steps to reproduce and the impact. We aim to acknowledge within 72 hours.

## Scope

In scope:

- the app building or showing a transaction that differs from what the user approves
  (wrong amount, destination or contract)
- XSS or injection through on-chain or indexer data that the app renders
- SDK bugs that encode wrong arguments or misreport balances or debts
- dependency or supply-chain issues in this repo

Out of scope:

- contract logic: report it in [tillcredit-contracts](https://github.com/Tillcredit/tillcredit-contracts/security/advisories/new)
- the indexer API: report it in [tillcredit-indexer](https://github.com/Tillcredit/tillcredit-indexer/security/advisories/new)
- Freighter itself
