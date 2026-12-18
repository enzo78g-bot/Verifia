/**
 * Configuration Supabase. Tant que ces variables sont vides, les comptes
 * restent désactivés et l'interface l'indique clairement.
 */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export function isSupabaseConfigured(): boolean {
  return supabaseUrl.startsWith("https://") && supabasePublishableKey.length > 20;
}
