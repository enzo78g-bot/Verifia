"use client";

import { useId, useRef, useState } from "react";
import { Bot, Send, User, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import type { Report } from "@/engine/types";
import type { Dictionary } from "@/i18n/dictionaries";

type Msg = { role: "user" | "assistant"; content: string };
type T = Dictionary["assistant"];

/** Discussion avec l'assistant, à partir du résultat qui vient d'être affiché. */
export function AssistantChat({
  t,
  locale,
  analysisId,
  report,
  analyzedText,
  pricingHref,
}: {
  t: T;
  locale: "fr" | "en";
  analysisId: string | null;
  report: Report;
  analyzedText: string;
  pricingHref: string;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<keyof T["errors"] | null>(null);
  const inputId = useId();
  const endRef = useRef<HTMLDivElement>(null);

  async function send(content: string) {
    const question = content.trim();
    if (!question || busy) return;
    if (question.length > 2000) {
      setError("badRequest");
      return;
    }
    setError(null);
    const next: Msg[] = [...messages, { role: "user", content: question }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          locale,
          analysisId,
          context: {
            text: analyzedText.slice(0, 10_000),
            score: report.score,
            level: report.level,
            category: report.category,
            signals: [...report.suspicious, ...report.reassuring].map((s) => ({ code: s.code, source: s.source, evidence: s.evidence?.slice(0, 300) ?? null })),
            limitations: report.limitations,
          },
          messages: next.slice(-20),
        }),
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        const code = data?.error as keyof T["errors"] | undefined;
        setError(code && code in t.errors ? code : "generic");
        setMessages(next.slice(0, -1));
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        setMessages([...next, { role: "assistant", content: answer }]);
        endRef.current?.scrollIntoView({ block: "nearest" });
      }
    } catch {
      setError("network");
      setMessages(next.slice(0, -1));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-6 rounded-2xl border border-brand-200 bg-brand-50/40 p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
        <Bot aria-hidden className="size-4 text-brand-600" />
        {t.title}
      </h3>
      <p className="mt-1 text-sm text-ink-muted">{t.intro}</p>

      {messages.length > 0 && (
        <ol className="mt-4 space-y-3" aria-live="polite">
          {messages.map((m, i) => (
            <li key={i} className="flex gap-3">
              {m.role === "user" ? (
                <User aria-hidden className="mt-1 size-4 shrink-0 text-ink-subtle" />
              ) : (
                <Bot aria-hidden className="mt-1 size-4 shrink-0 text-brand-600" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-ink-subtle">{m.role === "user" ? t.you : t.assistant}</p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-ink">
                  {m.content || (
                    <span className="inline-flex items-center gap-2 text-ink-muted">
                      <LoaderCircle aria-hidden className="size-3.5 animate-spin" /> {t.thinking}
                    </span>
                  )}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
      <div ref={endRef} />

      {messages.length === 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {t.suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => send(s)}
              disabled={busy}
              className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-ink hover:border-brand-300 hover:bg-brand-50"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {error && (
        <Notice tone="warning" className="mt-3">
          {t.errors[error]}{" "}
          {(error === "assistantPremium" || error === "chatQuotaReached") && (
            <Link href={pricingHref} className="font-medium text-brand-700 underline">
              {t.seePlans}
            </Link>
          )}
        </Notice>
      )}

      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
      >
        <label htmlFor={inputId} className="sr-only">
          {t.title}
        </label>
        <input
          id={inputId}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={2000}
          placeholder={t.placeholder}
          autoComplete="off"
          className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-subtle focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-100"
        />
        <Button type="submit" disabled={busy || !input.trim()} aria-label={t.send}>
          <Send aria-hidden className="size-4" />
        </Button>
      </form>
      <p className="mt-2 text-xs text-ink-subtle">{t.notice}</p>
    </section>
  );
}
