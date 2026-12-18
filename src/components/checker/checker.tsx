"use client";

import { useId, useRef, useState } from "react";
import { FileText, Link2, MessageSquareText, Upload, X, ShieldCheck, LoaderCircle, Megaphone } from "lucide-react";
import { AnalysisResult } from "./analysis-result";
import { AssistantChat } from "./assistant-chat";
import type { Report } from "@/engine/types";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { cn } from "@/lib/cn";
import { acceptAttribute, validateFile, validateText, validateUrl, type SubmissionError } from "@/lib/submission";
import type { Dictionary } from "@/i18n/dictionaries";

type Mode = "text" | "url" | "file";

type ApiResult = { analysisId: string | null; extractedText: string | null; report: Report };
type ApiError = keyof Dictionary["result"]["errors"] | SubmissionError;

/**
 * Zone centrale de vérification : validation dans le navigateur, puis envoi à
 * /api/analyze qui revalide tout côté serveur et renvoie le rapport réel.
 */
export function Checker({
  t,
  tr,
  locale,
  categoryNames,
  ta,
  pricingHref,
  assistantEnabled,
  communityHref,
  communityLabel,
}: {
  t: Dictionary["checker"];
  tr: Dictionary["result"];
  ta: Dictionary["assistant"];
  locale: "fr" | "en";
  categoryNames: Record<string, { title: string }>;
  pricingHref: string;
  assistantEnabled: boolean;
  communityHref: string;
  communityLabel: string;
}) {
  const [mode, setMode] = useState<Mode>("text");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<SubmissionError | null>(null);
  const [serverError, setServerError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ApiResult | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const textId = useId();
  const urlId = useId();
  const fileId = useId();
  const errorId = useId();

  const tabs: { key: Mode; label: string; Icon: typeof FileText }[] = [
    { key: "text", label: t.tabs.text, Icon: MessageSquareText },
    { key: "url", label: t.tabs.url, Icon: Link2 },
    { key: "file", label: t.tabs.file, Icon: FileText },
  ];

  const fieldClasses =
    "mt-2 w-full rounded-xl border border-line bg-surface text-sm text-ink placeholder:text-ink-subtle focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-100";

  function reset() {
    setError(null);
    setServerError(null);
  }

  function pickFile(next: File | null) {
    reset();
    setFile(next);
    if (next) setError(validateFile(next));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;
    const problem = mode === "text" ? validateText(text) : mode === "url" ? validateUrl(url) : validateFile(file);
    setError(problem);
    setServerError(null);
    if (problem) return;

    const body = new FormData();
    body.set("mode", mode);
    body.set("locale", locale);
    if (mode === "text") body.set("text", text);
    if (mode === "url") body.set("url", url);
    if (mode === "file" && file) body.set("file", file);

    setLoading(true);
    try {
      const res = await fetch("/api/analyze", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const code = data?.error as ApiError | undefined;
        setServerError(code && (code in tr.errors || code in t.errors) ? code : "generic");
        return;
      }
      setResult(data as ApiResult);
    } catch {
      setServerError("network");
    } finally {
      setLoading(false);
    }
  }

  function newAnalysis() {
    setResult(null);
    setText("");
    setUrl("");
    setFile(null);
    reset();
  }

  if (result) {
    return (
      <AnalysisResult
        report={result.report}
        t={tr}
        categoryNames={categoryNames}
        extractedText={result.extractedText}
        saved={Boolean(result.analysisId)}
        onReset={newAnalysis}
      >
        {result.report.status === "completed" && result.report.level !== "low" && (
          <div className="mt-6">
            <Button
              variant="secondary"
              onClick={() => {
                sessionStorage.setItem(
                  "vf_report_draft",
                  JSON.stringify({ text: (result.extractedText ?? (mode === "url" ? url : text)).slice(0, 5000), category: result.report.category ?? "" }),
                );
                window.location.href = communityHref;
              }}
            >
              <Megaphone aria-hidden className="size-4" /> {communityLabel}
            </Button>
          </div>
        )}
        {result.report.status === "completed" && !assistantEnabled && (
          <Notice className="mt-6">{ta.disabled}</Notice>
        )}
        {result.report.status === "completed" && assistantEnabled && (
          <AssistantChat
            t={ta}
            locale={locale}
            analysisId={result.analysisId}
            report={result.report}
            analyzedText={result.extractedText ?? (mode === "url" ? url : text)}
            pricingHref={pricingHref}
          />
        )}
      </AnalysisResult>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-2xl border border-line bg-surface p-4 text-left shadow-[var(--shadow-raised)] sm:p-6"
    >
      <h2 className="text-base font-semibold text-ink">{t.title}</h2>

      <div role="tablist" className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-surface-muted p-1">
        {tabs.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={mode === key}
            onClick={() => {
              setMode(key);
              reset();
            }}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs font-medium transition-colors sm:text-sm",
              mode === key ? "bg-surface text-ink shadow-sm" : "text-ink-muted hover:text-ink",
            )}
          >
            <Icon aria-hidden className="size-4 shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      <div className="mt-4">
        {mode === "text" && (
          <>
            <label htmlFor={textId} className="text-sm font-medium text-ink">
              {t.textLabel}
            </label>
            <textarea
              id={textId}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                reset();
              }}
              rows={6}
              placeholder={t.textPlaceholder}
              aria-invalid={!!error}
              aria-describedby={error ? errorId : undefined}
              className={cn(fieldClasses, "resize-y p-3")}
            />
          </>
        )}

        {mode === "url" && (
          <>
            <label htmlFor={urlId} className="text-sm font-medium text-ink">
              {t.urlLabel}
            </label>
            <input
              id={urlId}
              type="url"
              inputMode="url"
              autoComplete="off"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                reset();
              }}
              placeholder={t.urlPlaceholder}
              aria-invalid={!!error}
              aria-describedby={error ? errorId : undefined}
              className={cn(fieldClasses, "h-12 px-3")}
            />
          </>
        )}

        {mode === "file" && (
          <>
            <p id={fileId} className="text-sm font-medium text-ink">
              {t.fileLabel}
            </p>
            {file ? (
              <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-muted p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <FileText aria-hidden className="size-5 shrink-0 text-brand-600" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{file.name}</p>
                    <p className="text-xs text-ink-subtle">{(file.size / 1024 / 1024).toFixed(2)} {t.fileUnit}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    pickFile(null);
                    if (inputRef.current) inputRef.current.value = "";
                  }}
                  aria-label={t.fileRemove}
                  className="rounded-lg p-2 text-ink-muted hover:bg-surface hover:text-ink"
                >
                  <X aria-hidden className="size-4" />
                </button>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  pickFile(e.dataTransfer.files[0] ?? null);
                }}
                className={cn(
                  "mt-2 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-8 text-center transition-colors",
                  dragging ? "border-brand-400 bg-brand-50" : "border-line bg-surface-muted",
                )}
              >
                <Upload aria-hidden className="size-6 text-brand-600" />
                <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()}>
                  {t.fileChoose}
                </Button>
                <p className="text-xs text-ink-muted">{t.fileDrop}</p>
              </div>
            )}
            <input
              ref={inputRef}
              type="file"
              accept={acceptAttribute}
              aria-labelledby={fileId}
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
            />
            <p className="mt-2 text-xs text-ink-subtle">{t.fileHint}</p>
          </>
        )}
      </div>

      {error && (
        <p id={errorId} role="alert" className="mt-3 text-sm text-risk-high">
          {t.errors[error]}
        </p>
      )}

      {serverError && (
        <Notice tone="warning" className="mt-4 animate-fade-in">
          {(tr.errors as Record<string, string>)[serverError] ?? (t.errors as Record<string, string>)[serverError]}
        </Notice>
      )}

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-xs text-ink-subtle">
          <ShieldCheck aria-hidden className="mt-px size-4 shrink-0 text-risk-low" />
          {t.privacy}
        </p>
        <Button type="submit" size="lg" className="shrink-0" disabled={loading} aria-busy={loading}>
          {loading ? (
            <>
              <LoaderCircle aria-hidden className="size-4 animate-spin" /> {tr.loading}
            </>
          ) : (
            t.submit
          )}
        </Button>
      </div>
    </form>
  );
}
