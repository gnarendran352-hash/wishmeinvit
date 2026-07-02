"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { createPage, CmsPage } from "@/lib/api";
import { AdminSidebar } from "../../AdminDashboard";
import { Save, ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";

export default function CreatePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Omit<CmsPage, "id">>({
    title: "",
    slug: "",
    pageType: "custom",
    content: "",
    metaTitle: "",
    metaDescription: "",
    keywords: "",
    canonicalUrl: "",
    robots: "",
    ogTitle: "",
    ogDescription: "",
    ogImage: "",
    twitterCard: "",
    seoSchema: "",
    status: "draft",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSlugGen = () => {
    const generated = formData.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");
    setFormData({ ...formData, slug: generated });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      await createPage(formData);
      router.push("/admin/pages");
    } catch (error) {
      console.error("Error creating page:", error);
      alert("Failed to create page.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-zinc-50 overflow-hidden font-sans">
      <AdminSidebar active="/admin/pages" />
      <main className="flex-1 overflow-y-auto">
        <form onSubmit={handleSubmit} className="p-8 max-w-5xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <div className="flex items-center gap-4">
              <Link href="/admin/pages" className="p-2 bg-white border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors">
                <ArrowLeft className="w-5 h-5 text-zinc-600" />
              </Link>
              <div>
                <h1 className="text-3xl font-black text-zinc-900">Create New Page</h1>
                <p className="text-zinc-500 mt-1">Add a new CMS page to your website.</p>
              </div>
            </div>
            <button type="submit" disabled={loading} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all flex items-center gap-2 shadow-sm disabled:opacity-50">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
              Save Page
            </button>
          </div>

          <div className="grid grid-cols-3 gap-8">
            {/* Main Content Area */}
            <div className="col-span-2 space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-zinc-200">
                <h2 className="text-lg font-bold text-zinc-900 mb-4">Page Content</h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">Page Title</label>
                    <input required type="text" name="title" value={formData.title} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500" placeholder="e.g., Privacy Policy" />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">URL Slug</label>
                    <div className="flex gap-2">
                      <div className="flex-1 flex items-center px-4 bg-zinc-50 border border-zinc-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500">
                        <span className="text-zinc-400">/</span>
                        <input required type="text" name="slug" value={formData.slug} onChange={handleChange} className="w-full bg-transparent border-none focus:outline-none py-2 px-1 text-zinc-900" placeholder="privacy-policy" />
                      </div>
                      <button type="button" onClick={handleSlugGen} className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold rounded-xl transition-colors text-sm">
                        Generate
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">Content (HTML / Text)</label>
                    <textarea required name="content" value={formData.content} onChange={handleChange} rows={15} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono text-sm" placeholder="<h1>Your Content Here</h1>" />
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar Area (SEO & Status) */}
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-zinc-200">
                <h2 className="text-lg font-bold text-zinc-900 mb-4">Publishing</h2>
                <div>
                  <label className="block text-sm font-semibold text-zinc-700 mb-1">Status</label>
                  <select name="status" value={formData.status} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium">
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-zinc-200">
                <h2 className="text-lg font-bold text-zinc-900 mb-4">SEO Settings</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">Meta Title</label>
                    <input type="text" name="metaTitle" value={formData.metaTitle} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500" placeholder="SEO Title" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">Meta Description</label>
                    <textarea name="metaDescription" value={formData.metaDescription} onChange={handleChange} rows={3} className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500" placeholder="SEO Description..." />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">Keywords</label>
                    <input type="text" name="keywords" value={formData.keywords || ""} onChange={handleChange} placeholder="wedding, invitations, templates" className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">Canonical URL</label>
                    <input type="text" name="canonicalUrl" value={formData.canonicalUrl || ""} onChange={handleChange} placeholder="https://wishmeinvites.com/page" className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">Robots</label>
                    <input type="text" name="robots" value={formData.robots || ""} onChange={handleChange} placeholder="index, follow" className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500" />
                  </div>
                  
                  <div className="pt-4 border-t border-zinc-100">
                    <h3 className="text-sm font-bold text-zinc-900 mb-3">Open Graph (Social)</h3>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">OG Title</label>
                        <input type="text" name="ogTitle" value={formData.ogTitle || ""} onChange={handleChange} className="w-full px-3 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">OG Description</label>
                        <textarea name="ogDescription" value={formData.ogDescription || ""} onChange={handleChange} rows={2} className="w-full px-3 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">OG Image URL</label>
                        <input type="text" name="ogImage" value={formData.ogImage || ""} onChange={handleChange} className="w-full px-3 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-700 mb-1">Twitter Card</label>
                        <input type="text" name="twitterCard" value={formData.twitterCard || ""} onChange={handleChange} placeholder="summary_large_image" className="w-full px-3 py-1.5 bg-zinc-50 border border-zinc-200 rounded-lg text-sm" />
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-zinc-100">
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">JSON-LD Schema</label>
                    <textarea name="seoSchema" value={formData.seoSchema} onChange={handleChange} rows={5} className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono text-xs" placeholder='{ "@context": "https://schema.org", "@type": "WebPage" }' />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
