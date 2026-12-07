/** Token decimals for TUSDC and Stellar USDC. */
export const DECIMALS = 7;
export const UNIT = 10n ** BigInt(DECIMALS);
export const BPS_DENOMINATOR = 10_000n;

/**
 * Parse a decimal string ("12.5") into base units (125000000n).
 * Rejects more than 7 decimal places instead of rounding silently.
 */
export function toUnits(value: string): bigint {
  const s = value.trim();
  if (!/^\d+(\.\d+)?$/.test(s)) throw new Error(`not a positive decimal: "${value}"`);
  const [whole = "0", frac = ""] = s.split(".");
  if (frac.length > DECIMALS) throw new Error(`more than ${DECIMALS} decimal places: "${value}"`);
  return BigInt(whole) * UNIT + BigInt(frac.padEnd(DECIMALS, "0"));
}

/** Format base units as a decimal string, trimming trailing zeros, keeping at least `minFrac`. */
export function fromUnits(units: bigint, minFrac = 2): string {
  const neg = units < 0n;
  const abs = neg ? -units : units;
  const whole = abs / UNIT;
  let frac = (abs % UNIT).toString().padStart(DECIMALS, "0").replace(/0+$/, "");
  if (frac.length < minFrac) frac = frac.padEnd(minFrac, "0");
  const wholeStr = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${neg ? "-" : ""}${wholeStr}${frac ? `.${frac}` : ""}`;
}

/** `amount * bps / 10_000`, floored, matching the contracts. */
export function applyBps(amount: bigint, bps: number): bigint {
  return (amount * BigInt(bps)) / BPS_DENOMINATOR;
}

/** Basis points as a percent string: 800 → "8%". */
export function bpsToPercent(bps: number): string {
  return `${(bps / 100).toString()}%`;
}
