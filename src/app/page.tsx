import React from "react";
import HomePageClient from "./HomePageClient";
import { getPublishedTemplates } from "@/lib/api";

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
    templates = await getPublishedTemplates();
  } catch {
    // If API fails, continue with empty list
  }

  return <HomePageClient templates={templates} />;
}
