/* =============================================
   SUPABASE TEMPLATES — PostgreSQL CRUD
   Table: templates
   ============================================= */

import { supabase } from "./supabase";
import { generatePropertyId } from "./propertyIdService";

export interface SupabaseTemplate {
  id:           string;
  propertyId?:  string;
  name:         string;
  category:     string;
  preview_url:  string | null;
  template_url: string;
  config_url:   string | null;
  status:       "draft" | "published" | "hidden";
  tags:         string[];
  created_at:   string;
  updated_at:   string;
  // Optional display fields
  isPremium?:   boolean;
  showBranding?: boolean;
  price?:       string | number;
  currency?:    string;
  canvas_data?: string | null;
  thumbnail?:   string | null;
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
  const propertyId = await generatePropertyId(data.category);
  const { data: row, error } = await supabase
    .from("templates")
    .insert({ ...data, propertyId, updated_at: new Date().toISOString() })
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
  // We don't generate propertyId for Supabase templates since the column doesn't exist
  // and they are managed differently than Firestore templates.
  const finalData = { ...data, updated_at: new Date().toISOString() };
  // Remove fields that only exist in our frontend type but not in the Supabase schema cache
  delete finalData.isPremium;
  delete finalData.showBranding;
  delete finalData.propertyId;
  
  const { error } = await supabase
    .from("templates")
    .update(finalData)
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function setSupabaseTemplateStatus(
  id: string,
  status: SupabaseTemplate["status"]
): Promise<void> {
  return updateSupabaseTemplate(id, { status });
}

import { reindexPropertyIds } from "./propertyIdService";

/* ── Delete ── */

export async function deleteSupabaseTemplate(id: string): Promise<void> {
  // First, fetch the category of the template so we can re-index
  const { data } = await supabase.from("templates").select("category").eq("id", id).single();
  const category = data?.category;

  const { error } = await supabase.from("templates").delete().eq("id", id);
  if (error) throw new Error(error.message);

  // If deleted successfully, re-index remaining templates in that category
  if (category) {
    // Fire and forget
    reindexPropertyIds(category).catch(e => console.error("Failed to reindex property IDs", e));
  }
}

