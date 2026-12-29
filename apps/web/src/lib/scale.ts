/** The smallest 1, 2, 2.5 or 5 times a power of ten that is at least `v`, for the top of an axis. */
export function niceCeil(v: bigint): bigint {
  for (let p = 10n; ; p *= 10n) {
    for (const step of [p / 10n, p / 5n, p / 4n, p / 2n]) {
      if (step >= v) return step;
    }
  }
}
