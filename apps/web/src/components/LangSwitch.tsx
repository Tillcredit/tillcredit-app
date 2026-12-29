"use client";

import type { ReactNode } from "react";
import { setLang, useLang, type Lang } from "@/lib/lang";

const options: [Lang, string][] = [
  ["en", "English"],
  ["sw", "Kiswahili"],
];

export function LangSwitch(): ReactNode {
  const { lang, t } = useLang();
  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex gap-1" role="group" aria-label="Language / Lugha">
        {options.map(([code, name]) => (
          <button
            key={code}
            lang={code}
            aria-pressed={lang === code}
            className={`rounded-md border border-soil/25 px-3 py-1 text-sm ${lang === code ? "bg-soil text-white" : "bg-white"}`}
            onClick={() => setLang(code)}
          >
            {name}
          </button>
        ))}
      </div>
      {t.unchecked && <p className="text-xs text-ink/70">{t.unchecked}</p>}
    </div>
  );
}
