"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminSidebar } from "../AdminDashboard";
import { getAllBlogs, deleteBlog, BlogArticle } from "@/lib/api";
import { BookOpen, Plus, Edit, Trash2, Search, Loader2 } from "lucide-react";

export default function AdminBlogList() {
  const [loading, setLoading] = useState(true);
  const [blogs, setBlogs] = useState<BlogArticle[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    async function check() {
      try {
        const res = await fetch("/api/auth/login", { method: "GET", headers: { "Content-Type": "application/json" } });
        const data = await res.json().catch(() => ({ user: null }));
        if (!cancelled) {
          if (!res.ok || !data?.user) {
            router.push("/admin/login");
            return;
          }
          fetchBlogs();
        }
      } catch {
        if (!cancelled) {
          router.push("/admin/login");
        }
      }
    }
    check();
    return () => { cancelled = true; };
  }, [router]);

  const fetchBlogs = async () => {
    try {
      setLoading(true);
      const data = await getAllBlogs();
      setBlogs(data);
    } catch (error) {
      console.error("Error fetching blogs:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (confirm("Are you sure you want to delete this blog post?")) {
      await deleteBlog(id);
      fetchBlogs();
    }
  };

  const filteredBlogs = blogs.filter(b => 
    b.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    b.slug.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex h-screen bg-zinc-50 overflow-hidden font-sans">
      <AdminSidebar active="/admin/blog" />
      <main className="flex-1 overflow-y-auto">
        <div className="p-8 max-w-7xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-black text-zinc-900 flex items-center gap-3">
                <BookOpen className="w-8 h-8 text-indigo-600" />
                Blog Posts
              </h1>
              <p className="text-zinc-500 mt-1">Manage articles and content for your blog.</p>
            </div>
            <Link href="/admin/blog/create" className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-bold transition-all flex items-center gap-2 shadow-sm">
              <Plus className="w-5 h-5" />
              Create Post
            </Link>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-zinc-200 overflow-hidden">
            <div className="p-4 border-b border-zinc-100 bg-zinc-50/50">
              <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                <input 
                  type="text" 
                  placeholder="Search posts by title or slug..." 
                  className="w-full pl-10 pr-4 py-2 bg-white border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {loading ? (
              <div className="p-12 flex justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
              </div>
            ) : filteredBlogs.length === 0 ? (
              <div className="p-12 text-center text-zinc-500">
                No blog posts found. Create your first post!
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-50 text-zinc-500 text-sm border-b border-zinc-200">
                    <th className="py-4 px-6 font-semibold">Title</th>
                    <th className="py-4 px-6 font-semibold">Category</th>
                    <th className="py-4 px-6 font-semibold">Status</th>
                    <th className="py-4 px-6 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBlogs.map(blog => (
                    <tr key={blog.id} className="border-b border-zinc-100 hover:bg-zinc-50 transition-colors">
                      <td className="py-4 px-6 font-bold text-zinc-900">{blog.title}</td>
                      <td className="py-4 px-6 text-zinc-500">{typeof blog.category === "string" ? blog.category : (blog.category as any)?.name ?? "General"}</td>
                      <td className="py-4 px-6">
                        <span className={'px-2 py-1 rounded-md text-xs font-bold ' + (blog.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700')}>
                          {blog.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex justify-end gap-2">
                          <Link href={'/admin/blog/' + blog.id + '/edit'} className="p-2 text-zinc-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                            <Edit className="w-4 h-4" />
                          </Link>
                          <button onClick={() => handleDelete(blog.id)} className="p-2 text-zinc-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
