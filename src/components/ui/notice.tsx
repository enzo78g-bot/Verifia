import { Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/cn";

type Tone = "info" | "warning";

export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: Tone;
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const Icon = tone === "warning" ? TriangleAlert : Info;
  return (
    <div
      role={tone === "warning" ? "alert" : "status"}
      className={cn(
        "flex gap-3 rounded-xl border p-4 text-sm",
        tone === "warning" ? "border-risk-mid/30 bg-risk-mid-bg text-ink" : "border-brand-200 bg-brand-50 text-ink",
        className,
      )}
    >
      <Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", tone === "warning" ? "text-risk-mid" : "text-brand-600")} />
      <div>
        {title && <p className="font-medium">{title}</p>}
        <div className={cn(title && "mt-1 text-ink-muted")}>{children}</div>
      </div>
    </div>
  );
}
