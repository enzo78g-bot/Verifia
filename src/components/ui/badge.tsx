import { cn } from "@/lib/cn";

type Tone = "neutral" | "brand" | "low" | "mid" | "high";

const tones: Record<Tone, string> = {
  neutral: "bg-surface-muted text-ink-muted ring-line",
  brand: "bg-brand-50 text-brand-700 ring-brand-200",
  low: "bg-risk-low-bg text-risk-low ring-risk-low/20",
  mid: "bg-risk-mid-bg text-risk-mid ring-risk-mid/20",
  high: "bg-risk-high-bg text-risk-high ring-risk-high/20",
};

export function Badge({ tone = "neutral", className, ...props }: React.ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset", tones[tone], className)}
      {...props}
    />
  );
}
