import { ChevronDown } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";

export function FaqList({ items }: { items: Dictionary["faq"] }) {
  return (
    <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
      {items.map((item) => (
        <details key={item.q} className="group p-5 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-medium text-ink">
            {item.q}
            <ChevronDown aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-subtle transition-transform group-open:rotate-180" />
          </summary>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
