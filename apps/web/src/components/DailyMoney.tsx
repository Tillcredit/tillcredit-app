"use client";

import { fromUnits, type DailyStats } from "@tillcredit/sdk";
import { useState, type KeyboardEvent, type ReactNode } from "react";
import { useIndexer } from "@/lib/hooks";
import { niceCeil } from "@/lib/scale";
import { TOKEN_CODE } from "@/lib/sdk";
import { Amount } from "./Amount";

const series = [
  { key: "redeemed", label: "Spent at dealers" },
  { key: "repaid", label: "Repaid to the pool" },
  { key: "paid_to_farmers", label: "Paid to farmers" },
] as const;

const dayFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const dayLabel = (day: string): string => dayFormat.format(new Date(`${day}T00:00:00Z`));

/** The last 30 days of money movement. Hidden without an indexer, or with one too old to know. */
export function DailyMoney(): ReactNode {
  const { data } = useIndexer("daily", (i) => i.daily());
  // The charts share one highlighted day, so a day can be read across all three.
  const [active, setActive] = useState<number | null>(null);
  if (!data || data.length === 0) return null;

  const rows = data.map((d) => ({ day: d.day, values: series.map((s) => BigInt(d[s.key])) }));
  const max = rows.reduce((m, r) => r.values.reduce((a, b) => (b > a ? b : a), m), 0n);
  const moved = rows.filter((r) => r.values.some((v) => v > 0n)).reverse();

  return (
    <section className="flex flex-col gap-3" aria-labelledby="daily-money">
      <h2 id="daily-money" className="text-xl font-semibold">
        Last {rows.length} days
      </h2>
      {max === 0n ? (
        <p className="text-ink/80">No money moved in this period.</p>
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-3">
            {series.map((s, i) => (
              <Bars
                key={s.key}
                label={s.label}
                days={data}
                values={rows.map((r) => r.values[i] ?? 0n)}
                top={niceCeil(max)}
                active={active}
                onActive={setActive}
              />
            ))}
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer text-soil">Show as a table</summary>
            <div className="mt-2 overflow-x-auto rounded-lg border border-soil/15 bg-white p-4">
              <table className="w-full text-left">
                <caption className="mb-2 text-left text-ink/70">
                  {TOKEN_CODE} per day (UTC). Days when no money moved are left out.
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="py-1 pr-4">
                      Day
                    </th>
                    {series.map((s) => (
                      <th key={s.key} scope="col" className="py-1 pl-4 text-right">
                        {s.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {moved.map((r) => (
                    <tr key={r.day} className="border-t border-soil/10">
                      <th scope="row" className="py-1 pr-4 font-normal whitespace-nowrap">
                        {dayLabel(r.day)}
                      </th>
                      {r.values.map((v, i) => (
                        <td key={series[i]?.key} className="py-1 pl-4 text-right">
                          <Amount value={v} code={false} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}

interface BarsProps {
  label: string;
  days: DailyStats[];
  values: bigint[];
  /** Top of the scale, the same in every chart so their bars can be compared. */
  top: bigint;
  active: number | null;
  onActive: (index: number | null) => void;
}

function Bars({ label, days, values, top, active, onActive }: BarsProps): ReactNode {
  const last = days.length - 1;
  const total = values.reduce((a, b) => a + b, 0n);
  const day = active === null ? undefined : days[active]?.day;
  const shown = day === undefined || active === null ? total : (values[active] ?? 0n);

  function onKeyDown(e: KeyboardEvent): void {
    const next = { ArrowLeft: (active ?? last + 1) - 1, ArrowRight: (active ?? last - 1) + 1, Home: 0, End: last }[e.key];
    if (e.key === "Escape") onActive(null);
    if (next === undefined) return;
    e.preventDefault();
    onActive(Math.min(last, Math.max(0, next)));
  }

  return (
    <div className="rounded-lg border border-soil/15 bg-white p-4">
      <div className="text-xs uppercase tracking-wide text-ink/70">{label}</div>
      <div className="mt-1 text-xl font-semibold text-soil">
        <Amount value={shown} />
      </div>
      <div className="text-xs text-ink/70">{day === undefined ? `${days.length}-day total` : dayLabel(day)}</div>
      <div className="mt-3 text-xs tabular-nums text-ink/70" aria-hidden>
        {fromUnits(top, 0)}
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={`${label}, by day`}
        aria-orientation="horizontal"
        aria-valuemin={1}
        aria-valuemax={days.length}
        aria-valuenow={(active ?? last) + 1}
        aria-valuetext={`${day === undefined ? `${days.length}-day total` : dayLabel(day)}: ${fromUnits(shown)} ${TOKEN_CODE}`}
        className="flex h-24 touch-pan-y border-y border-t-soil/10 border-b-soil/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-soil"
        onKeyDown={onKeyDown}
        onBlur={() => onActive(null)}
        onPointerLeave={() => onActive(null)}
      >
        {values.map((v, i) => (
          <div
            key={days[i]?.day}
            className={`flex flex-1 items-end px-px ${active === i ? "bg-soil/10" : ""}`}
            onPointerEnter={() => onActive(i)}
            onPointerDown={() => onActive(i)}
          >
            {v > 0n && (
              <div
                className="mx-auto min-h-0.5 w-full max-w-6 rounded-t bg-soil"
                style={{ height: `${Number((v * 10_000n) / top) / 100}%` }}
              />
            )}
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-ink/70" aria-hidden>
        <span>{dayLabel(days[0]?.day ?? "")}</span>
        <span>{dayLabel(days[last]?.day ?? "")}</span>
      </div>
    </div>
  );
}
