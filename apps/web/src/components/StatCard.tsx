import type { ReactNode } from "react";

export function StatCard({ label, children, hint }: { label: string; children: ReactNode; hint?: string }): ReactNode {
  return (
    <div className="rounded-lg border border-soil/15 bg-white p-4">
      <div className="text-xs uppercase tracking-wide text-ink/70">{label}</div>
      <div className="mt-1 text-lg font-semibold md:text-xl text-soil">{children}</div>
      {hint && <div className="mt-1 text-xs text-ink/70">{hint}</div>}
    </div>
  );
}

export function Card({ title, children }: { title: string; children: ReactNode }): ReactNode {
  return (
    <section className="rounded-lg border border-soil/15 bg-white p-5">
      <h2 className="mb-3 font-semibold text-soil">{title}</h2>
      {children}
    </section>
  );
}
