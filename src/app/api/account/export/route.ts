import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/account/data";

/** Export RGPD : toutes les données du compte connecté, au format JSON. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const supabase = await createClient();
  const [profile, analyses, consents, reports] = await Promise.all([
    supabase.from("profiles").select("display_name, locale, country, keep_history, created_at").eq("id", user.id).maybeSingle(),
    supabase
      .from("analyses")
      .select("*, analysis_inputs(*), analysis_signals(*), analysis_checks(*), chat_messages(*)")
      .eq("user_id", user.id),
    supabase.from("consents").select("type, version, granted_at, withdrawn_at").eq("user_id", user.id),
    supabase.from("community_reports").select("category_code, anonymized_text, status, created_at").eq("author_id", user.id),
  ]);

  const body = {
    exported_at: new Date().toISOString(),
    account: { id: user.id, email: user.email },
    profile: profile.data,
    analyses: analyses.data ?? [],
    consents: consents.data ?? [],
    community_reports: reports.data ?? [],
  };
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="verifia-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "cache-control": "no-store",
    },
  });
}
