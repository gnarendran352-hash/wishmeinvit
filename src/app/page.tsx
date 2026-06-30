import React from "react";
import HomePageClient from "./HomePageClient";
import { getAllSupabaseTemplates } from "@/lib/supabaseTemplates";

export async function generateMetadata() {
  return {
    title: "Wish Me Invites | Create Beautiful Digital Invitations",
    description: "Digital Invitations, Wedding Websites, RSVP management & top wedding vendors – everything you need in one place.",
    openGraph: {
      title: "Wish Me Invites | Create Beautiful Digital Invitations",
      description: "Design stunning wedding & event invitations in minutes. Free templates, instant download, WhatsApp sharing.",
      type: "website",
      url: "https://wishmeinvites.com",
    },
  };
}

export default async function HomePage() {
  let templates: any[] = [];
  try {
    const { getAllSupabaseTemplates } = await import("@/lib/supabaseTemplates");
    const supabaseTpls = await getAllSupabaseTemplates();
    templates = [...supabaseTpls];
  } catch {
    // If Supabase is unavailable, continue
  }
  
  try {
    const { getPublishedTemplates } = await import("@/lib/adminFirestore");
    const firebaseTpls = await getPublishedTemplates();
    const adaptedFirebase = firebaseTpls.map(t => ({
      id: t.id,
      name: t.name,
      category: t.category,
      created_at: (t.createdAt as any)?.seconds ? new Date((t.createdAt as any).seconds * 1000).toISOString() : new Date().toISOString(),
      preview_url: t.thumbnailBase64 || null, // Map thumbnailBase64 to preview_url
      template_url: "",
      status: t.status,
      tags: t.tags || [],
      isPremium: t.isPremium,
      price: t.price,
      currency: t.currency,
      propertyId: t.propertyId,
    }));
    templates = [...templates, ...adaptedFirebase];
  } catch {
    // If Firebase fails, continue
  }

  // Deduplicate templates by propertyId (Firebase takes precedence if duplicates exist)
  const dedupedMap = new Map<string, any>();
  templates.forEach(t => {
    if (t.propertyId) {
      dedupedMap.set(t.propertyId, t);
    } else {
      dedupedMap.set(t.id, t);
    }
  });
  templates = Array.from(dedupedMap.values());


  // Always render the full HomePageClient with live template data
  return <HomePageClient templates={templates} />;
}
