import React from "react";
import { getBlogBySlug } from "@/lib/cmsService";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { notFound } from "next/navigation";
import { Metadata } from "next";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;
  const blog = await getBlogBySlug(resolvedParams.slug);
  
  if (!blog) return { title: "Blog Not Found" };

  return {
    title: blog.metaTitle || blog.title,
    description: blog.metaDescription,
    openGraph: {
      title: blog.metaTitle || blog.title,
      description: blog.metaDescription,
      images: blog.featuredImage ? [blog.featuredImage] : [],
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: blog.metaTitle || blog.title,
      description: blog.metaDescription,
      images: blog.featuredImage ? [blog.featuredImage] : [],
    }
  };
}

export default async function BlogPostPage({ params }: Props) {
  const resolvedParams = await params;
  const blog = await getBlogBySlug(resolvedParams.slug);

  if (!blog || blog.status !== "published") {
    notFound();
  }

  // Example basic schema fallback if missing
  const defaultSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": blog.title,
    "image": blog.featuredImage ? [blog.featuredImage] : [],
    "author": {
      "@type": "Person",
      "name": blog.author || "Wish Me Invites"
    }
  };

  const schemaJson = blog.seoSchema ? blog.seoSchema : JSON.stringify(defaultSchema);

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 font-sans">
      <SiteHeader config={{ headerMenu: [], footerLinks: [], socialLinks: [], contactInfo: { email: "", phone: "", address: "" } }} />
      <main className="flex-1 py-12">
        {/* Inject SEO Schema */}
        <script type="application-ld+json" dangerouslySetInnerHTML={{ __html: schemaJson }} />
        
        <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <header className="mb-10 text-center">
            {blog.category && (
              <span className="text-indigo-600 font-bold uppercase tracking-wider text-sm mb-4 inline-block">{typeof blog.category === "string" ? blog.category : (blog.category as any)?.name ?? ""}</span>
            )}
            <h1 className="text-4xl sm:text-5xl font-black text-zinc-900 mb-6 leading-tight">{blog.title}</h1>
            <div className="flex items-center justify-center gap-4 text-zinc-500 font-medium text-sm">
              {blog.author && <span>By {blog.author}</span>}
              {blog.readingTime && (
                <>
                  <span>?</span>
                  <span>{blog.readingTime}</span>
                </>
              )}
            </div>
          </header>

          {blog.featuredImage && (
            <div className="mb-12 rounded-3xl overflow-hidden shadow-xl aspect-video relative">
              <img src={blog.featuredImage} alt={blog.title} className="w-full h-full object-cover" />
            </div>
          )}

          <div 
            className="prose prose-zinc prose-lg mx-auto bg-white p-8 sm:p-12 rounded-3xl shadow-sm border border-zinc-100"
            dangerouslySetInnerHTML={{ __html: blog.content }} 
          />

          {blog.tags && blog.tags.length > 0 && (
            <div className="max-w-3xl mx-auto mt-8 flex flex-wrap gap-2">
              {blog.tags.map((tag: string, i: number) => (
                <span key={i} className="px-4 py-2 bg-indigo-50 text-indigo-700 font-bold text-sm rounded-full">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </article>
      </main>
      <SiteFooter config={{ headerMenu: [], footerLinks: [], socialLinks: [], contactInfo: { email: "", phone: "", address: "" } }} />
    </div>
  );
}
