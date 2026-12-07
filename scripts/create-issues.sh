#!/usr/bin/env bash
# Creates every planned tillcredit-app issue, with labels, in one run.
# Usage: scripts/create-issues.sh  |  DRY_RUN=1 scripts/create-issues.sh  |  REPO=you/fork …
# Safe to re-run: labels are upserted and issues with an existing title are skipped.
DEFAULT_REPO="Tillcredit/tillcredit-app"
# --- shared helpers (same in all three TillCredit repos) ---------------------------
set -euo pipefail
REPO="${REPO:-$DEFAULT_REPO}"
DRY_RUN="${DRY_RUN:-0}"
command -v gh >/dev/null || { echo "gh CLI is required" >&2; exit 1; }

label() { # name color description
  if [ "$DRY_RUN" = 1 ]; then echo "label: $1"; return; fi
  gh label create "$1" --repo "$REPO" --color "$2" --description "$3" --force >/dev/null
}

common_labels() {
  label "type: feature"       "1d76db" "New functionality"
  label "type: bug"           "d73a4a" "Something is wrong"
  label "type: test"          "0e8a16" "Tests and verification"
  label "type: docs"          "0075ca" "Documentation"
  label "type: chore"         "cfd3d7" "Tooling, CI, maintenance"
  label "complexity: low"     "c2e0c6" "A few hours; good for newcomers"
  label "complexity: medium"  "fbca04" "One to three days"
  label "complexity: high"    "b60205" "Multi-day; needs design discussion first"
  label "good first issue"    "7057ff" "Good for newcomers"
  label "help wanted"         "008672" "Extra attention is needed"
}

EXISTING=""
load_existing() {
  [ "$DRY_RUN" = 1 ] && return
  EXISTING="$(gh issue list --repo "$REPO" --state all --limit 500 --json title --jq '.[].title')"
}

# issue "title" "label,label" "summary" "criterion|criterion|…" "tech stack"
issue() {
  local title="$1" labels="$2" summary="$3" criteria="$4" stack="$5" body
  if grep -Fxq -- "$title" <<<"$EXISTING"; then echo "skip (exists): $title"; return; fi
  body="## Summary
$summary

## Acceptance Criteria
$(tr '|' '\n' <<<"$criteria" | sed 's/^/- [ ] /')

## Tech Stack
$stack"
  if [ "$DRY_RUN" = 1 ]; then printf '\n=== %s [%s]\n%s\n' "$title" "$labels" "$body"; return; fi
  gh issue create --repo "$REPO" --title "$title" --label "$labels" --body "$body" >/dev/null
  echo "created: $title"
}
# ----------------------------------------------------------------------------------

common_labels
label "app" "5319e7" "apps/web (Next.js)"
label "sdk" "5319e7" "packages/sdk"
label "a11y" "bfdadc" "Accessibility"
load_existing

WEB="Next.js 16 (static export), React 19, TypeScript 6, Tailwind 4, @tillcredit/sdk, Freighter"
SDK="TypeScript 6, @stellar/stellar-sdk 17, vitest"

issue "feat(web): show settlement progress on the lot page" \
  "type: feature,complexity: low,app,good first issue" \
  "After \`pay_lot\`, lots are settled by repeated \`distribute\` calls of up to 10 farmers. Show \`cursor / deliveries\` as a progress bar and the number of batches left on /lot." \
  "progress bar reads cursor and delivery count from the SDK|label such as '3 of 12 farmers paid · 1 batch left'|hidden for open and cancelled lots|works without the indexer" \
  "$WEB"

issue "feat(web): mobile-first farmer view" \
  "type: feature,complexity: medium,app" \
  "Farmers mostly use low-end Android phones. Rework /farmer for a 360px width: large tap targets, the remaining credit as the main number, and the redeem form in one column." \
  "no horizontal scroll at 360px|tap targets ≥ 44px|Lighthouse mobile performance ≥ 90 on /farmer|screenshots in the PR" \
  "$WEB"

issue "feat(web): add Swahili, Hausa and Yoruba translations" \
  "type: feature,complexity: medium,app,help wanted" \
  "Most target users don't read English as a first language. Add i18n with a language switcher, and start with the farmer and dealer pages." \
  "i18n library chosen that works with static export|all strings on /farmer and /dealer extracted|sw, ha and yo translations reviewed by a native speaker|language choice persisted in localStorage" \
  "$WEB"

issue "feat(web): dealer QR code for redemptions" \
  "type: feature,complexity: medium,app" \
  "At the shop counter, typing a G-address is error-prone. The dealer page shows a QR code that encodes the dealer address, and the farmer page can scan it to fill the redeem form." \
  "QR generated client-side on /dealer|camera scan on /farmer with a manual-entry fallback|scanned address is validated and checked against the approved list before signing|tested on Android Chrome" \
  "$WEB"

issue "test(web): Playwright end-to-end test of the demo flow" \
  "type: test,complexity: high,app,help wanted" \
  "Cover /demo → /farmer redeem → /lot read-only against testnet in CI, with a test signer that replaces Freighter." \
  "Signer injected through a test-only provider; no keys in the repo (generated per run, funded by friendbot)|flow passes against the live testnet deployment|runs on manual dispatch and nightly, not on every PR|traces uploaded on failure" \
  "$WEB, Playwright"

issue "fix(web): detect a Freighter network mismatch" \
  "type: bug,complexity: low,app,good first issue" \
  "If Freighter is set to Mainnet, signing fails with an unclear error. Read the wallet's network and show a clear prompt to switch to Testnet before any transaction." \
  "network checked on connect and before each write|Notice explains how to switch to Testnet in Freighter|write buttons disabled while mismatched|unit test for the check" \
  "$WEB"

issue "feat(web): export lot payouts as CSV" \
  "type: feature,complexity: low,app,good first issue" \
  "Coop accountants need the per-farmer breakdown (gross, levy, repaid, paid) for their books. Add a 'Download CSV' button on settled lots." \
  "CSV with farmer, kg, gross, levy, repaid and paid in TUSDC with 7 decimals|filename includes the lot id and crop|uses indexer data when available, otherwise on-chain data" \
  "$WEB"

issue "chore(web): accessibility audit with axe" \
  "type: chore,complexity: low,app,a11y,good first issue" \
  "Run axe on every page and fix the findings: contrast, labels, focus order and button names." \
  "axe reports zero serious or critical issues on all 8 pages|keyboard-only walkthrough of the demo flow works|findings and fixes listed in the PR" \
  "$WEB, axe-core"

issue "feat(sdk): publish @tillcredit/sdk to npm" \
  "type: chore,complexity: medium,sdk" \
  "Other coop tools should be able to use the SDK. Add a build (ESM and types), changesets, and a release workflow that publishes on tag." \
  "tsup or tsc build emits ESM and .d.ts|changesets configured|release workflow publishes with npm provenance|README shows install and usage" \
  "$SDK, changesets"

issue "feat(sdk): smart-wallet signer adapter" \
  "type: feature,complexity: high,sdk,help wanted" \
  "Many farmers will never install a browser extension. Add a Signer implementation for passkey-based smart wallets, so that redemption can be signed on a phone with biometrics." \
  "design note comparing available Stellar passkey kits|Signer adapter that passes the existing write() flow|works with \`require_auth\` on contract accounts in a testnet demo|docs and tests" \
  "$SDK"

issue "feat(sdk): typed event decoding helpers" \
  "type: feature,complexity: medium,sdk" \
  "The indexer decodes 17 contract events in Go. Mirror that in the SDK (\`decodeEvent(topic, value)\`), so that front ends can follow live events without the indexer." \
  "typed union for all 17 events matching the contract spec|decoder tested on real testnet event XDR fixtures|exported from the package index" \
  "$SDK"

echo "done: $REPO"
