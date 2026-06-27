/* =============================================
   SUPABASE CLIENT
   Used for Supabase Storage + PostgreSQL templates
   ============================================= */

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL  = process.env.NEXT_PUBLIC_SUPABASE_URL  ?? "";
const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

if (!SUPABASE_URL || !SUPABASE_ANON) {
  console.warn(
    "⚠️ Supabase env vars missing. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local"
  );
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON);

export const STORAGE_BUCKET = "templates";
