"use client";
import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { updateBlog, BlogArticle } from "@/lib/cmsService";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { AdminSidebar } from "../../../AdminDashboard";
import { Save, ArrowLeft, Loader2, Image as ImageIcon } from "lucide-react";
import Link from "next/link";

export default function EditBlogClient() {
  const router = useRouter();
  const params = useParams();
  const blogId = params.blogId as string;
  
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [formData, setFormData] = useState<Partial<BlogArticle>>({
    title: "",
    slug: "",
    featuredImage: "",
    author: "",
    category: "",
    content: "",
    metaTitle: "",
    metaDescription: "",
    seoSchema: "",
    tags: [],
    readingTime: "",
    status: "draft"
  });

  useEffect(() => {
    async function loadBlog() {
      try {
        const docRef = doc(db, "blogs", blogId);
        const snapshot = await getDoc(docRef);
        if (snapshot.exists()) {
          setFormData(snapshot.data() as Partial<BlogArticle>);
        } else {
          alert("Blog not found");
          router.push("/admin/blog");
        }
      } catch (err) {
        console.error(err);
      } finally {
        setInitialLoading(false);
      }
    }
    loadBlog();
  }, [blogId, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleTagsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, tags: e.target.value.split(",").map(t => t.trim()) });
  };

  const handleSlugGen = () => {
    if (!formData.title) return;
    const generated = formData.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");
    setFormData({ ...formData, slug: generated });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      await updateBlog(blogId, formData);
      alert("Blog post saved successfully!");
      router.push("/admin/blog");
    } catch (error) {
      console.error("Error updating blog:", error);
      alert("Failed to update blog.");
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) return <div className="flex h-screen items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>;

  return (
    <div className="flex h-screen bg-zinc-50 overflow-hidden font-sans">
      <AdminSidebar active="/admin/blog" />
      <main className="flex-1 overflow-y-auto">
        <form onSubmit={handleSubmit} className="p-8 max-w-5xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <div className="flex items-center gap-4">
              <Link href="/admin/blog" className="p-2 bg-white border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-colors">
                <ArrowLeft className="w-5 h-5 text-zinc-600" />
              </Link>
              <div>
                <h1 className="text-3xl font-black text-zinc-900">Edit Blog Post</h1>
                <p className="text-zinc-500 mt-1">Editing article: {formData.title}</p>
              </div>
            </div>
            <button type="submit" disabled={loading} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all flex items-center gap-2 shadow-sm disabled:opacity-50">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
              Save Changes
            </button>
          </div>

          <div className="grid grid-cols-3 gap-8">
            {/* Main Content Area */}
            <div className="col-span-2 space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-zinc-200">
                <h2 className="text-lg font-bold text-zinc-900 mb-4">Post Content</h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">Post Title</label>
                    <input required type="text" name="title" value={formData.title || ""} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500" />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">URL Slug</label>
                    <div className="flex gap-2">
                      <div className="flex-1 flex items-center px-4 bg-zinc-50 border border-zinc-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-500">
                        <span className="text-zinc-400">/blog/</span>
                        <input required type="text" name="slug" value={formData.slug || ""} onChange={handleChange} className="w-full bg-transparent border-none focus:outline-none py-2 px-1 text-zinc-900" />
                      </div>
                      <button type="button" onClick={handleSlugGen} className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold rounded-xl transition-colors text-sm">
                        Generate
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">Content (HTML / Text)</label>
                    <textarea required name="content" value={formData.content || ""} onChange={handleChange} rows={12} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono text-sm" />
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-zinc-200">
                <h2 className="text-lg font-bold text-zinc-900 mb-4">Meta Information</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">Author</label>
                    <input type="text" name="author" value={formData.author || ""} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">Reading Time</label>
                    <input type="text" name="readingTime" value={formData.readingTime || ""} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500" />
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar Area */}
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-zinc-200">
                <h2 className="text-lg font-bold text-zinc-900 mb-4">Publishing</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">Status</label>
                    <select name="status" value={formData.status || "draft"} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium">
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">Category</label>
                    <input type="text" name="category" value={formData.category || ""} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">Tags (comma separated)</label>
                    <input type="text" value={(formData.tags || []).join(", ")} onChange={handleTagsChange} className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500" />
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-zinc-200">
                <h2 className="text-lg font-bold text-zinc-900 mb-4">Featured Image</h2>
                <div className="space-y-2">
                  <div className="w-full h-32 bg-zinc-100 rounded-xl flex items-center justify-center border-2 border-dashed border-zinc-300 overflow-hidden">
                    {formData.featuredImage ? (
                      <img src={formData.featuredImage} alt="Featured" className="w-full h-full object-cover" />
                    ) : (
                      <ImageIcon className="w-8 h-8 text-zinc-400" />
                    )}
                  </div>
                  <input type="text" name="featuredImage" value={formData.featuredImage || ""} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm" placeholder="Image URL..." />
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-zinc-200">
                <h2 className="text-lg font-bold text-zinc-900 mb-4">SEO Settings</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">Meta Title</label>
                    <input type="text" name="metaTitle" value={formData.metaTitle || ""} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">Meta Description</label>
                    <textarea name="metaDescription" value={formData.metaDescription || ""} onChange={handleChange} rows={3} className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-zinc-700 mb-1">JSON-LD Schema</label>
                    <textarea name="seoSchema" value={formData.seoSchema || ""} onChange={handleChange} rows={4} className="w-full px-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono text-xs" />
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
