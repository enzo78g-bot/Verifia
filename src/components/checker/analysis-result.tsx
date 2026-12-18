"use client";

import { CircleCheck, CircleAlert, Eye, Globe, Sparkles, ListChecks, Info, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { Report, Signal } from "@/engine/types";
import type { Dictionary } from "@/i18n/dictionaries";

type T = Dictionary["result"];

const levelTone = { low: "low", moderate: "mid", high: "high" } as const;
const levelColor = { low: "text-risk-low", moderate: "text-risk-mid", high: "text-risk-high" } as const;
const levelStroke = { low: "stroke-risk-low", moderate: "stroke-risk-mid", high: "stroke-risk-high" } as const;

function ScoreGauge({ score, level, t }: { score: number; level: keyof typeof levelTone; t: T }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-36 shrink-0" role="img" aria-label={`${t.scoreLabel} : ${score} ${t.outOf}`}>
      <svg viewBox="0 0 120 120" className="size-full -rotate-90">
        <circle cx="60" cy="60" r={r} className="fill-none stroke-surface-muted" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          className={cn("fill-none transition-[stroke-dashoffset] duration-700", levelStroke[level])}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn("text-4xl font-semibold tabular-nums", levelColor[level])}>{score}</span>
        <span className="text-xs text-ink-subtle">{t.outOf}</span>
      </div>
    </div>
  );
}

const sourceIcon = { observed: Eye, verified: Globe, ai_hypothesis: Sparkles } as const;

function SignalItem({ s, t }: { s: Signal; t: T }) {
  const Icon = sourceIcon[s.source];
  const label = (t.signals as Record<string, string>)[s.code] ?? s.code;
  return (
    <li className="rounded-xl border border-line bg-surface p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-ink">{label}</p>
        <span className="inline-flex items-center gap-1 text-xs text-ink-subtle">
          <Icon aria-hidden className="size-3.5" />
          {t.sources[s.source]}
        </span>
      </div>
      {s.evidence && (
        <p className="mt-1 break-words text-xs text-ink-muted">
          <span className="font-medium">{t.evidence} : </span>« {s.evidence} »
        </p>
      )}
    </li>
  );
}

function Section({ title, Icon, children }: { title: string; Icon: typeof Info; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
        <Icon aria-hidden className="size-4 text-brand-600" />
        {title}
      </h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function AnalysisResult({
  report,
  t,
  categoryNames,
  extractedText,
  saved,
  onReset,
  children,
}: {
  report: Report;
  t: T;
  categoryNames: Record<string, { title: string }>;
  extractedText: string | null;
  saved: boolean;
  onReset: () => void;
  children?: React.ReactNode;
}) {
  if (report.status === "insufficient") {
    return (
      <div className="animate-fade-in rounded-2xl border border-line bg-surface p-6 text-left shadow-[var(--shadow-raised)]">
        <h2 className="text-lg font-semibold text-ink">{t.insufficientTitle}</h2>
        <p className="mt-2 text-sm text-ink-muted">{t.insufficientBody}</p>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-ink">
          {report.recommendations.map((r) => (
            <li key={r}>{(t.reco as Record<string, string>)[r]}</li>
          ))}
        </ul>
        <Button variant="secondary" className="mt-6" onClick={onReset}>
          <RotateCcw aria-hidden className="size-4" /> {t.newAnalysis}
        </Button>
      </div>
    );
  }

  const level = report.level!;
  return (
    <div className="animate-fade-in rounded-2xl border border-line bg-surface p-4 text-left shadow-[var(--shadow-raised)] sm:p-6" aria-live="polite">
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
        <ScoreGauge score={report.score!} level={level} t={t} />
        <div className="flex-1 text-center sm:text-left">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-subtle">{t.scoreLabel}</p>
          <h2 className={cn("mt-1 text-2xl font-semibold", levelColor[level])}>{t.levels[level]}</h2>
          <p className="mt-2 text-sm text-ink-muted">{t.levelHints[level]}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
            <Badge tone={levelTone[level]}>
              {t.confidence} : {report.confidence} / 100
            </Badge>
            <Badge tone="brand">{report.category ? categoryNames[report.category]?.title : t.noCategory}</Badge>
          </div>
          <p className="mt-2 text-xs text-ink-subtle">{t.confidenceHint}</p>
        </div>
      </div>

      <Section title={t.recoTitle} Icon={ListChecks}>
        <ul className="space-y-2">
          {report.recommendations.map((r) => (
            <li key={r} className="flex gap-2 text-sm text-ink">
              <CircleCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-600" />
              {(t.reco as Record<string, string>)[r]}
            </li>
          ))}
        </ul>
      </Section>

      <div className="grid gap-x-6 lg:grid-cols-2">
        <Section title={t.suspiciousTitle} Icon={CircleAlert}>
          {report.suspicious.length ? (
            <ul className="space-y-2">
              {report.suspicious.map((s) => (
                <SignalItem key={s.code} s={s} t={t} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted">{t.noneSuspicious}</p>
          )}
        </Section>
        <Section title={t.reassuringTitle} Icon={CircleCheck}>
          {report.reassuring.length ? (
            <ul className="space-y-2">
              {report.reassuring.map((s) => (
                <SignalItem key={s.code} s={s} t={t} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted">{t.noneReassuring}</p>
          )}
        </Section>
      </div>

      <Section title={t.checksTitle} Icon={Globe}>
        {report.checks.length ? (
          <ul className="divide-y divide-line rounded-xl border border-line">
            {report.checks.map((c) => (
              <li key={c.code} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span className="text-ink">{(t.checks as Record<string, string>)[c.code] ?? c.code}</span>
                <Badge tone={c.status === "ok" ? "low" : c.status === "failed" ? "high" : "neutral"}>{t.checkStatus[c.status]}</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-muted">{t.noChecks}</p>
        )}
      </Section>

      {report.aiSummary && (
        <Section title={t.aiTitle} Icon={Sparkles}>
          <p className="text-sm text-ink">{report.aiSummary}</p>
          <p className="mt-2 text-xs text-ink-subtle">{t.aiNotice}</p>
        </Section>
      )}

      {extractedText && (
        <Section title={t.extractedTitle} Icon={Eye}>
          <p className="max-h-40 overflow-auto whitespace-pre-wrap rounded-xl bg-surface-muted p-3 text-xs text-ink-muted">{extractedText}</p>
        </Section>
      )}

      <Section title={t.limitsTitle} Icon={Info}>
        <ul className="list-disc space-y-1 pl-5 text-sm text-ink-muted">
          {report.limitations.map((l) => (
            <li key={l}>{t.limits[l]}</li>
          ))}
          <li>{t.always}</li>
        </ul>
      </Section>

      {children}

      <div className="mt-6 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-ink-subtle">{saved ? t.saved : t.notSavedAnon}</p>
        <Button variant="secondary" onClick={onReset}>
          <RotateCcw aria-hidden className="size-4" /> {t.newAnalysis}
        </Button>
      </div>
    </div>
  );
}
