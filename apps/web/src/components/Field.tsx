import type { ReactNode } from "react";

export function Field({
  label,
  value,
  onChange,
  placeholder,
  hint,
  mono,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  mono?: boolean;
}): ReactNode {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <input
        className={`rounded-md border border-soil/25 bg-white px-3 py-2 ${mono === true ? "font-mono text-xs" : ""}`}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <span className="text-xs text-ink/50">{hint}</span>}
    </label>
  );
}

/** Parse user input safely; returns null instead of throwing. */
export function tryParse<T>(f: () => T): T | null {
  try {
    return f();
  } catch {
    return null;
  }
}
