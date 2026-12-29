export function formatDate(unixSeconds: bigint, locale?: string): string {
  return new Date(Number(unixSeconds) * 1000).toLocaleDateString(locale, { dateStyle: "medium" });
}
