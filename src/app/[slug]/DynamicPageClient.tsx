"use client";
/**
 * Dynamic CMS Page — Client Component
 * Fetches page data from Firestore on the client at runtime.
 * Header/footer links pulled from siteConfig (Menu Manager).
 */
import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { getCmsPageBySlug, incrementPageViewCount, getSiteConfig, DEFAULT_SITE_CONFIG } from "@/lib/firestore";
import BlockRenderer from "@/components/cms/BlockRenderer";
import type { CmsPage, SiteConfig } from "@/lib/types";
import Link from "next/link";

function Spinner() {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <div className="flex flex-col items-center gap-4 text-zinc-400">
        <div className="w-8 h-8 border-2 border-pink-300 border-t-pink-500 rounded-full animate-spin" />
        <p className="text-sm font-medium">Loading page...</p>
      </div>
    </div>
  );
}

export default function DynamicCmsPage() {
  const searchParams = useSearchParams();
  const isPreview    = searchParams.get("preview") === "true";

  const [slug,      setSlug]      = useState<string>("");
  const [page,      setPage]      = useState<CmsPage | null>(null);
  const [loading,   setLoading]   = useState(true);
  const [notFound,  setNotFound]  = useState(false);
  const [config,    setConfig]    = useState<SiteConfig>(DEFAULT_SITE_CONFIG);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const path = window.location.pathname.replace(/^\/|\/$/g, "");
      setSlug(path);
    }
  }, []);

  // Load site config (header/footer menu) — runs once
  useEffect(() => {
    getSiteConfig().then(setConfig).catch(() => {});
  }, []);

  // Load page content
  useEffect(() => {
    // Wait until we have extracted the slug from the URL
    if (slug === "") return;
    
    if (slug === "placeholder") { setLoading(false); setNotFound(true); return; }
    getCmsPageBySlug(slug)
      .then(p => {
        if (!p || (p.status !== "published" && !isPreview)) {
          setNotFound(true);
        } else {
          setPage(p);
          incrementPageViewCount(p.id).catch(() => {});
          // Update document title + meta from CMS SEO fields
          document.title = p.seoTitle || p.title || "Wish Me Invites";
          const metaDesc = document.querySelector("meta[name='description']");
          if (metaDesc && p.seoDescription) metaDesc.setAttribute("content", p.seoDescription);
          const metaRobots = document.querySelector("meta[name='robots']");
          if (metaRobots && p.robots) metaRobots.setAttribute("content", p.robots);
        }
        setLoading(false);
      })
      .catch(() => { setNotFound(true); setLoading(false); });
  }, [slug, isPreview]);

  if (loading) return <Spinner />;

  if (notFound || !page) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center px-4">
          <p className="text-8xl font-black text-zinc-100 mb-4">404</p>
          <h1 className="text-2xl font-bold text-zinc-800 mb-2">Page Not Found</h1>
          <p className="text-zinc-500 mb-6">This page doesn&apos;t exist or isn&apos;t published yet.</p>
          <Link href="/" className="px-6 py-3 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-full font-semibold text-sm hover:shadow-lg transition-all">
            Go Home
          </Link>
        </div>
      </div>
    );
  }

  const headerLinks = config.headerMenu.filter(m => m.enabled).sort((a, b) => a.order - b.order);
  const footerLinks = config.footerLinks.filter(m => m.enabled).sort((a, b) => a.order - b.order);
  const socialLinks = config.socialLinks.filter(s => s.enabled);

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* ── Navigation ── */}
      <nav className="sticky top-0 z-40 bg-white border-b border-pink-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between">
          <Link href="/" className="flex-shrink-0">
            <img src="/logo.png" alt="Wish Me Invites" className="h-14 w-auto object-contain" />
          </Link>
          {/* Desktop nav from Menu Manager — only show items with valid labels */}
          <div className="hidden md:flex items-center gap-5">
            {headerLinks
              .filter(item => item.label && item.label.trim().length > 0 && item.url && item.url.startsWith("/"))
              .map(item => (
                <Link
                  key={item.id}
                  href={item.url}
                  target={item.openInNewTab ? "_blank" : undefined}
                  rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                  className="text-sm font-medium text-zinc-600 hover:text-[#ec4899] transition-colors"
                >
                  {item.label}
                </Link>
              ))}
          </div>
          <div className="md:hidden">
            <Link href="/" className="text-sm font-medium text-zinc-600 hover:text-[#ec4899]">Home</Link>
          </div>
        </div>
      </nav>

      {/* ── Preview Banner ── */}
      {isPreview && (
        <div className="bg-amber-400 text-amber-900 text-center py-2 text-sm font-bold">
          🔍 Preview Mode — This page is not yet published
        </div>
      )}

      {/* ── Page Content ── */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-12">
        <BlockRenderer blocks={page.blocks} />
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-zinc-100 py-8 mt-8 bg-zinc-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-wrap justify-center gap-4 mb-4">
            {footerLinks.map(item => (
              <Link
                key={item.id}
                href={item.url}
                target={item.openInNewTab ? "_blank" : undefined}
                className="text-xs text-zinc-400 hover:text-pink-500 transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>
          {socialLinks.length > 0 && (
              <div className="flex justify-center gap-3 mb-4">
                {socialLinks.map(s => {
                  let iconClass = s.icon ? s.icon.toLowerCase() : s.platform.toLowerCase();
                  if (iconClass === "facebook") iconClass = "facebook-f";
                  if (iconClass === "pinterest") iconClass = "pinterest-p";
                  return (
                    <a
                      key={s.platform}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={s.platform}
                      className="w-10 h-10 rounded-full flex items-center justify-center text-sm transition-all hover:scale-110"
                      style={{ background: "#ec4899", color: "#fff" }}
                    >
                      <i className={`fa-brands fa-${iconClass}`} />
                    </a>
                  );
                })}
              </div>
            )}
          <p className="text-center text-sm text-zinc-400">
            &copy; {new Date().getFullYear()} Wish Me Invites. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
