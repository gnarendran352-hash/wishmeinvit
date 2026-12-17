/* =============================================
   SUPABASE TEMPLATES — PostgreSQL CRUD
   Table: templates
   ============================================= */

import { supabase } from "./supabase";

export interface SupabaseTemplate {
  id:           string;
  name:         string;
  category:     string;
  preview_url:  string | null;
  template_url: string;
  config_url:   string | null;
  status:       "draft" | "published" | "hidden";
  tags:         string[];
  created_at:   string;
  updated_at:   string;
}

export type NewTemplate = Omit<SupabaseTemplate, "id" | "created_at" | "updated_at">;

/* ── Read ── */

export async function getAllSupabaseTemplates(): Promise<SupabaseTemplate[]> {
  const { data, error } = await supabase
    .from("templates")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data as SupabaseTemplate[];
}

export async function getPublishedSupabaseTemplates(): Promise<SupabaseTemplate[]> {
  const { data, error } = await supabase
    .from("templates")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data as SupabaseTemplate[];
}

export async function getSupabaseTemplateById(id: string): Promise<SupabaseTemplate | null> {
  const { data, error } = await supabase
    .from("templates")
    .select("*")
    .eq("id", id)
    .single();
  if (error) return null;
  return data as SupabaseTemplate;
}

/* ── Create ── */

export async function createSupabaseTemplate(data: NewTemplate): Promise<SupabaseTemplate> {
  const { data: row, error } = await supabase
    .from("templates")
    .insert({ ...data, updated_at: new Date().toISOString() })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return row as SupabaseTemplate;
}

/* ── Update ── */

export async function updateSupabaseTemplate(
  id: string,
  data: Partial<Omit<SupabaseTemplate, "id" | "created_at">>
): Promise<void> {
  const { error } = await supabase
    .from("templates")
    .update({ ...data, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function setSupabaseTemplateStatus(
  id: string,
  status: SupabaseTemplate["status"]
): Promise<void> {
  return updateSupabaseTemplate(id, { status });
}

/* ── Delete ── */

export async function deleteSupabaseTemplate(id: string): Promise<void> {
  const { error } = await supabase.from("templates").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
