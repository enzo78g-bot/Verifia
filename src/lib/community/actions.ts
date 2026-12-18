"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { anonymize } from "@/engine/anonymize";
import { extractEntities } from "@/engine/extractors/entities";
import { isOfficialDomain, registrableDomain } from "@/engine/extractors/domains";
import { CATEGORY_CODES } from "@/engine/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionUser } from "@/lib/account/data";
import { staffOrNull } from "@/lib/admin/auth";
import { rateLimit } from "@/lib/rate-limit";

export type ReportState = { error?: "generic" | "unavailable" | "login" | "tooShort" | "consent" | "category" | "rateLimited"; done?: boolean };
const CONSENT_VERSION = "2026-12-18";

export async function submitReport(_: ReportState, form: FormData): Promise<ReportState> {
  const admin = createAdminClient();
  if (!admin) return { error: "unavailable" };
  const user = await getSessionUser();
  if (!user) return { error: "login" };
  const parsed = z
    .object({ text: z.string().trim().min(20).max(5000), category: z.enum(CATEGORY_CODES), consent: z.literal("on") })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return { error: field === "consent" ? "consent" : field === "category" ? "category" : "tooShort" };
  }
  if (!(await rateLimit(`report:${user.id}`, 10, 86_400)).ok) return { error: "rateLimited" };

  // Anonymisation côté serveur, même si le navigateur l'a déjà montrée.
  const clean = anonymize(parsed.data.text);
  if (clean.length < 20) return { error: "tooShort" };
  await admin.from("consents").insert({ user_id: user.id, type: "community_database", version: CONSENT_VERSION });
  const { error } = await admin.from("community_reports").insert({ author_id: user.id, category_code: parsed.data.category, anonymized_text: clean.slice(0, 5000) });
  if (error) return { error: "generic" };
  revalidatePath("/[locale]/community", "page");
  return { done: true };
}

export async function withdrawReport(form: FormData) {
  const admin = createAdminClient();
  const user = await getSessionUser();
  const id = z.uuid().safeParse(form.get("id"));
  if (!admin || !user || !id.success) return;
  await admin.from("community_reports").update({ status: "withdrawn", updated_at: new Date().toISOString() }).eq("id", id.data).eq("author_id", user.id);
  revalidatePath("/[locale]/community", "page");
}

/** Décision de modération. En cas d'approbation, les domaines peuvent rejoindre la base d'indicateurs. */
export async function moderateReport(form: FormData) {
  const admin = createAdminClient();
  const staff = await staffOrNull("moderator");
  const p = z
    .object({ id: z.uuid(), decision: z.enum(["approved", "rejected"]), reason: z.string().max(1000).optional(), addIndicators: z.literal("on").optional(), text: z.string().max(5000).optional() })
    .safeParse(Object.fromEntries(form));
  if (!admin || !staff || !p.success) return;
  const { id, decision, reason, addIndicators, text } = p.data;

  const update: Record<string, unknown> = { status: decision, updated_at: new Date().toISOString() };
  // Le modérateur peut corriger l'anonymisation ; le texte repasse quand même par l'anonymiseur.
  if (text && text.trim().length >= 20) update.anonymized_text = anonymize(text).slice(0, 5000);
  await admin.from("community_reports").update(update).eq("id", id);
  await admin.from("moderation_events").insert({ report_id: id, moderator_id: staff.id, decision, reason: reason?.trim() || null });

  if (decision === "approved" && addIndicators === "on") {
    const { data } = await admin.from("community_reports").select("anonymized_text, category_code").eq("id", id).maybeSingle();
    const domains = [...new Set(extractEntities(String(data?.anonymized_text ?? "")).domains.map(registrableDomain))].filter((d) => !isOfficialDomain(d));
    if (domains.length) {
      await admin.from("known_indicators").upsert(
        domains.map((d) => ({ kind: "domain", value: d, is_hashed: false, category_code: data?.category_code ?? null, source: `community:${id}`, validated_at: new Date().toISOString() })),
        { onConflict: "kind,value", ignoreDuplicates: true },
      );
    }
  }
  await admin.from("audit_logs").insert({ actor_id: staff.id, action: `report.${decision}`, target_type: "community_report", target_id: id });
  revalidatePath("/[locale]/admin", "layout");
  revalidatePath("/[locale]/community", "page");
}
