"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { staffOrNull } from "./auth";
import { registrableDomain } from "@/engine/extractors/domains";

async function audit(actor: string, action: string, targetType: string, targetId: string, metadata: Record<string, unknown> = {}) {
  await createAdminClient()?.from("audit_logs").insert({ actor_id: actor, action, target_type: targetType, target_id: targetId, metadata });
}

export async function setUserRole(form: FormData) {
  const staff = await staffOrNull("admin");
  const admin = createAdminClient();
  const p = z.object({ userId: z.uuid(), role: z.enum(["user", "moderator", "admin"]) }).safeParse(Object.fromEntries(form));
  if (!staff || !admin || !p.success || p.data.userId === staff.id) return; // jamais son propre rôle
  await admin.from("profiles").update({ role: p.data.role }).eq("id", p.data.userId);
  await audit(staff.id, "user.role_changed", "user", p.data.userId, { role: p.data.role });
  revalidatePath("/[locale]/admin", "layout");
}

export async function toggleCategory(form: FormData) {
  const staff = await staffOrNull("admin");
  const admin = createAdminClient();
  const p = z.object({ code: z.string().regex(/^[a-z][a-zA-Z]*$/), active: z.enum(["true", "false"]) }).safeParse(Object.fromEntries(form));
  if (!staff || !admin || !p.success) return;
  await admin.from("scam_categories").update({ active: p.data.active === "true" }).eq("code", p.data.code);
  await audit(staff.id, "category.toggled", "category", p.data.code, { active: p.data.active });
  revalidatePath("/[locale]/admin", "layout");
}

export async function addIndicator(form: FormData) {
  const staff = await staffOrNull("moderator");
  const admin = createAdminClient();
  const p = z.object({ domain: z.string().trim().toLowerCase().regex(/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/) }).safeParse(Object.fromEntries(form));
  if (!staff || !admin || !p.success) return;
  const value = registrableDomain(p.data.domain);
  await admin.from("known_indicators").upsert({ kind: "domain", value, is_hashed: false, source: `manual:${staff.id}`, validated_at: new Date().toISOString() }, { onConflict: "kind,value" });
  await audit(staff.id, "indicator.added", "indicator", value);
  revalidatePath("/[locale]/admin", "layout");
}

export async function removeIndicator(form: FormData) {
  const staff = await staffOrNull("admin");
  const admin = createAdminClient();
  const id = z.uuid().safeParse(form.get("id"));
  if (!staff || !admin || !id.success) return;
  await admin.from("known_indicators").delete().eq("id", id.data);
  await audit(staff.id, "indicator.removed", "indicator", id.data);
  revalidatePath("/[locale]/admin", "layout");
}
