import { Badge } from "@/components/ui/badge";
import type { AnalysisRow } from "@/lib/account/data";
import type { Dictionary } from "@/i18n/dictionaries";

export function RiskBadge({ row, t }: { row: AnalysisRow; t: Dictionary["account"] }) {
  if (row.status !== "completed" || !row.risk_level) return <Badge>{t.status[row.status]}</Badge>;
  const tone = row.risk_level === "low" ? "low" : row.risk_level === "moderate" ? "mid" : "high";
  return <Badge tone={tone}>{t.levels[row.risk_level]}</Badge>;
}
