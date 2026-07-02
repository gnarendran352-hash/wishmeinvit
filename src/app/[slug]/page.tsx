import React from "react";
import { getPageBySlug } from "@/lib/cmsService";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { notFound } from "next/navigation";
import { Metadata } from "next";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPageBySlug(slug);
  
  if (!page) return { title: "Page Not Found" };

  return {
    title: page.metaTitle || page.title,
    description: page.metaDescription,
    keywords: page.keywords ? page.keywords.split(',').map((k: string) => k.trim()) : [],
    alternates: {
      canonical: page.canonicalUrl || undefined,
    },
    robots: {
      index: !page.robots?.includes('noindex'),
      follow: !page.robots?.includes('nofollow'),
      googleBot: {
        index: !page.robots?.includes('noindex'),
        follow: !page.robots?.includes('nofollow'),
      }
    },
    openGraph: {
      title: page.ogTitle || page.metaTitle || page.title,
      description: page.ogDescription || page.metaDescription,
      images: page.ogImage ? [{ url: page.ogImage }] : [],
      type: "website",
    },
    twitter: {
      card: (page.twitterCard as any) || "summary_large_image",
      title: page.ogTitle || page.metaTitle || page.title,
      description: page.ogDescription || page.metaDescription,
      images: page.ogImage ? [page.ogImage] : [],
    }
  };
}

import BlockRenderer from "@/components/CmsBlocks/BlockRenderer";

export default async function DynamicPageRoute({ params }: Props) {
  const { slug } = await params;
  const page = await getPageBySlug(slug);

  if (!page || page.status !== "published") {
    notFound();
  }

  const defaultSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": page.title,
    "description": page.metaDescription
  };

  const schemaJson = page.seoSchema ? page.seoSchema : JSON.stringify(defaultSchema);

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 font-sans">
      <SiteHeader config={{ headerMenu: [], footerLinks: [], socialLinks: [], contactInfo: { email: "", phone: "", address: "" } }} />
      <main className="flex-1">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schemaJson }} />
        {page.blocks && page.blocks.length > 0 ? (
          <BlockRenderer blocks={page.blocks} />
        ) : (
          <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <header className="mb-10 text-center">
              <h1 className="text-4xl sm:text-5xl font-black text-zinc-900 mb-6 leading-tight">{page.title}</h1>
            </header>
            <div 
              className="prose prose-zinc prose-lg mx-auto bg-white p-8 sm:p-12 rounded-3xl shadow-sm border border-zinc-100"
              dangerouslySetInnerHTML={{ __html: page.content }} 
            />
          </article>
        )}
      </main>
      <SiteFooter config={{ headerMenu: [], footerLinks: [], socialLinks: [], contactInfo: { email: "", phone: "", address: "" } }} />
    </div>
  );
}
