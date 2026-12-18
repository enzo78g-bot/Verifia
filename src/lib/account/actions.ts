"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { localeFrom } from "@/lib/safe-redirect";
import { getSessionUser } from "./data";

export type AccountState = { error?: "generic" | "deleteMismatch" | "deleteUnavailable"; done?: boolean };

const profileSchema = z.object({
  display_name: z.string().trim().max(80).transform((v) => v || null),
  locale: z.enum(["fr", "en"]),
  keep_history: z.literal("on").optional(),
});

export async function updateProfile(_: AccountState, form: FormData): Promise<AccountState> {
  const user = await getSessionUser();
  if (!user) return { error: "generic" };
  const parsed = profileSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "generic" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: parsed.data.display_name,
      locale: parsed.data.locale,
      keep_history: parsed.data.keep_history === "on",
    })
    .eq("id", user.id);
  if (error) return { error: "generic" };
  revalidatePath("/[locale]/account", "layout");
  return { done: true };
}

export async function deleteAnalysis(form: FormData) {
  const user = await getSessionUser();
  const id = z.uuid().safeParse(form.get("id"));
  if (!user || !id.success) return;
  const supabase = await createClient();
  // RLS garantit qu'on ne peut supprimer que ses propres analyses.
  const { data } = await supabase.from("analyses").delete().eq("id", id.data).select("id");
  if (data?.length) {
    await supabase.storage.from("analysis-files").list(`${user.id}/${id.data}`).then(async ({ data: files }) => {
      if (files?.length) await supabase.storage.from("analysis-files").remove(files.map((f) => `${user.id}/${id.data}/${f.name}`));
    });
  }
  revalidatePath("/[locale]/account", "layout");
}

export async function deleteAccount(_: AccountState, form: FormData): Promise<AccountState> {
  const locale = localeFrom(form.get("locale"));
  const expected = locale === "en" ? "DELETE" : "SUPPRIMER";
  if (String(form.get("confirm") ?? "").trim() !== expected) return { error: "deleteMismatch" };

  const user = await getSessionUser();
  if (!user) return { error: "generic" };
  const admin = createAdminClient();
  if (!admin) return { error: "deleteUnavailable" };

  // Fichiers d'abord (le stockage n'est pas supprimé en cascade), puis le compte :
  // la suppression de auth.users efface profils, analyses, conversations et consentements.
  const folders = await admin.storage.from("analysis-files").list(user.id, { limit: 1000 });
  for (const folder of folders.data ?? []) {
    const files = await admin.storage.from("analysis-files").list(`${user.id}/${folder.name}`, { limit: 1000 });
    const paths = (files.data ?? []).map((f) => `${user.id}/${folder.name}/${f.name}`);
    if (paths.length) await admin.storage.from("analysis-files").remove(paths);
  }
  await admin.from("audit_logs").insert({ actor_id: user.id, action: "account.deleted", target_type: "user", target_id: user.id });
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { error: "generic" };

  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(`/${locale}`);
}
