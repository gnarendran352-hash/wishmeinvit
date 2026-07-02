"use client";
import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, FileImage, Tag, BarChart3, LogOut, Heart,
  Eye, MessageSquare, QrCode, TrendingUp, Loader2, RefreshCw,
  Plus, Settings, Activity, Crown, Mail, ExternalLink,
  ChevronRight, Zap, Globe, Copy, Check, Layers, Menu, X,
  Users, ArrowUpRight, ArrowDownRight, Sparkles, FileText, Navigation, ShieldAlert,
} from "lucide-react";
import { getDashboardStats, getAdminLogs, getTopTemplates } from "@/lib/api";
import type { DashboardStats, AdminLog } from "@/lib/adminTypes";

/* ── Shared Nav ── */
export const ADMIN_NAV = [
  { href: "/admin",              icon: <LayoutDashboard className="w-4.5 h-4.5" />, label: "Overview",      emoji: "📊" },
  { href: "/admin/templates",   icon: <FileImage className="w-4.5 h-4.5" />,       label: "Templates",     emoji: "🖼️" },
  { href: "/admin/pages",       icon: <FileText className="w-4.5 h-4.5" />,        label: "Pages",         emoji: "?" },
  { href: "/admin/blog",        icon: <FileText className="w-4.5 h-4.5" />,        label: "Blog Posts",    emoji: "?" },
  { href: "/admin/invitations", icon: <Mail className="w-4.5 h-4.5" />,            label: "Invitations",   emoji: "💌" },
  { href: "/admin/elements",    icon: <Layers className="w-4.5 h-4.5" />,          label: "Elements",      emoji: "✨" },
  { href: "/admin/categories",  icon: <Tag className="w-4.5 h-4.5" />,             label: "Categories",    emoji: "🏷️" },
  { href: "/admin/analytics",   icon: <BarChart3 className="w-4.5 h-4.5" />,       label: "Analytics",     emoji: "📈" },
  { href: "/admin/menu-manager",icon: <Navigation className="w-4.5 h-4.5" />,      label: "Menu Manager",  emoji: "🔗" },
  { href: "/admin/homepage-builder", icon: <Globe className="w-4.5 h-4.5" />,      label: "Homepage Builder", emoji: "🏠" },
  { href: "/admin/feature-toggles", icon: <Zap className="w-4.5 h-4.5" />,         label: "Feature Toggles", emoji: "⚡" },
  { href: "/admin/system-settings", icon: <Settings className="w-4.5 h-4.5" />,    label: "System Settings", emoji: "⚙️" },
  { href: "/admin/transactions",      icon: <Activity className="w-4.5 h-4.5" />,    label: "Transactions",   emoji: "💰" },
  { href: "/admin/payment-settings", icon: <Settings className="w-4.5 h-4.5" />,   label: "Payment Settings", emoji: "💳" },
  { href: "/admin/system-diagnostics", icon: <ShieldAlert className="w-4.5 h-4.5" />, label: "System Diagnostics", emoji: "🚨" },
];

/* ── Shared Sidebar ── */
export function AdminSidebar({ active }: { active: string }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  // Auto-close drawer when route changes (nav item clicked)
  useEffect(() => { setMobileOpen(false); }, [pathname]);

  return (
    <>
      {/* ── Mobile topbar ── */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white border-b border-pink-100 shadow-sm flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-2">
          <img src="/logo.png" alt="Wish Me Invites" className="h-12 w-auto object-contain" />
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
            <p className="text-emerald-600 text-[9px] font-bold uppercase tracking-widest">Admin</p>
          </div>
        </div>
        <button onClick={() => setMobileOpen(true)}
          className="p-2 text-zinc-500 hover:text-[#ec4899] hover:bg-pink-50 rounded-xl transition-all">
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* ── Mobile backdrop ── */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-[55] bg-black/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
      )}

      {/* ── Sidebar (desktop: sticky, mobile: slide-in drawer) ── */}
      <aside className={`
        fixed top-0 left-0 bottom-0 w-64 bg-white flex flex-col z-[60]
        border-r border-pink-100 shadow-lg transition-transform duration-300 ease-in-out
        lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:z-auto lg:flex-shrink-0 lg:overflow-hidden
        ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
      `}>
        {/* Logo */}
        <div className="p-4 border-b border-pink-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="Wish Me Invites" className="h-14 w-auto object-contain" />
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
              <p className="text-emerald-600 text-[9px] font-bold uppercase tracking-widest">Admin Panel</p>
            </div>
          </div>
          <button onClick={() => setMobileOpen(false)} className="lg:hidden p-1.5 text-zinc-400 hover:text-[#ec4899] rounded-lg transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 flex flex-col gap-0.5 overflow-y-auto">
          <p className="text-zinc-400 text-[9px] font-black uppercase tracking-widest px-3 pt-2 pb-1">Navigation</p>
          {ADMIN_NAV.map(item => {
            const isActive = active === item.href;
            return (
              <Link key={item.href} href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all text-sm font-semibold group ${
                  isActive
                    ? "bg-gradient-to-r from-[#ec4899] to-[#f97316] text-white shadow-md shadow-pink-200"
                    : "text-zinc-500 hover:text-[#ec4899] hover:bg-pink-50"
                }`}>
                <span className={`flex-shrink-0 transition-all ${isActive ? "text-white" : "text-zinc-400 group-hover:text-[#ec4899]"}`}>
                  {item.icon}
                </span>
                <span className="flex-1">{item.label}</span>
                {isActive && <div className="w-1.5 h-1.5 bg-white/70 rounded-full" />}
              </Link>
            );
          })}
        </nav>

        {/* Bottom actions */}
        <div className="p-3 border-t border-pink-100 flex flex-col gap-0.5">
          <Link href="/" target="_blank"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-zinc-400 hover:text-[#ec4899] hover:bg-pink-50 transition-all text-sm font-medium">
            <Globe className="w-4 h-4" />
            <span className="flex-1">Public Site</span>
            <ExternalLink className="w-3 h-3 opacity-40" />
          </Link>
          <button onClick={async () => { await fetch("/api/auth/login", { method: "DELETE" }); window.location.href = "/admin/login"; }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-red-400 hover:text-red-600 hover:bg-red-50 transition-all text-sm font-semibold">
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}

/* ── Stat card with gradient icon ── */
function StatCard({ label, value, icon, gradient, trend }: {
  label: string; value: number | string;
  icon: React.ReactNode; gradient: string; trend?: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-zinc-100/80 shadow-sm hover:shadow-lg transition-all duration-300 group cursor-default">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${gradient} shadow-sm group-hover:scale-110 transition-transform duration-300`}>
          <span className="text-white">{icon}</span>
        </div>
        {trend && (
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5 ${
            trend.startsWith("+") ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"
          }`}>
            {trend.startsWith("+") ? <ArrowUpRight className="w-2.5 h-2.5" /> : <ArrowDownRight className="w-2.5 h-2.5" />}
            {trend}
          </span>
        )}
      </div>
      <p className="text-3xl font-black text-[#1a0a0c] leading-none mb-1.5 tabular-nums">{value}</p>
      <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">{label}</p>
    </div>
  );
}

/* ── Activity item ── */
function ActivityItem({ log }: { log: AdminLog & { id: string } }) {
  const colorMap: Record<string, string> = {
    template_created:   "bg-emerald-100 text-emerald-700",
    template_updated:   "bg-blue-100 text-blue-700",
    template_deleted:   "bg-red-100 text-red-700",
    template_published: "bg-violet-100 text-violet-700",
    template_hidden:    "bg-zinc-100 text-zinc-600",
    template_archived:  "bg-orange-100 text-orange-700",
    pricing_changed:    "bg-amber-100 text-amber-700",
    category_added:     "bg-teal-100 text-teal-700",
    category_deleted:   "bg-red-100 text-red-700",
    category_updated:   "bg-blue-100 text-blue-700",
  };
  const labelMap: Record<string, string> = {
    template_created:   "Created",    template_updated:   "Updated",
    template_deleted:   "Deleted",    template_published: "Published",
    template_hidden:    "Hidden",     template_archived:  "Archived",
    pricing_changed:    "Pricing",    category_added:     "+ Category",
    category_deleted:   "– Category", category_updated:   "Category",
  };
  const ts = log.timestamp as { toDate?: () => Date } | null;
  const date = ts?.toDate ? ts.toDate() : null;
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-zinc-50 last:border-0 group hover:bg-zinc-50/60 rounded-lg px-2 -mx-2 transition-colors">
      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex-shrink-0 ${colorMap[log.action] ?? "bg-zinc-100 text-zinc-500"}`}>
        {labelMap[log.action] ?? log.action}
      </span>
      <p className="text-sm text-zinc-700 flex-1 truncate font-medium">{log.targetName || log.targetId.slice(0, 12)}</p>
      {date && <p className="text-[10px] text-zinc-300 flex-shrink-0 font-mono">{date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>}
    </div>
  );
}

/* ── Usage bar ── */
function UsageBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="w-full bg-zinc-100 rounded-full h-1.5 overflow-hidden">
      <div
        className="h-full bg-gradient-to-r from-[#722F37] to-[#B76E79] rounded-full transition-all duration-700"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/* ── Main Dashboard ── */
export default function AdminDashboard() {
  const [authed,       setAuthed]       = useState(false);
  const [authLoading,  setAuthLoading]  = useState(true);
  const [stats,        setStats]        = useState<DashboardStats | null>(null);
  const [logs,         setLogs]         = useState<(AdminLog & { id: string })[]>([]);
  const [topTemplates, setTopTemplates] = useState<{ id: string; name: string; usageCount: number; viewCount: number }[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [refreshing,   setRefreshing]   = useState(false);
  const [copied,       setCopied]       = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function check() {
      try {
        const res = await fetch("/api/auth/login", { method: "GET", headers: { "Content-Type": "application/json" } });
        const data = await res.json().catch(() => ({ user: null }));
        if (!cancelled) {
          if (!res.ok || !data?.user) {
            window.location.href = "/admin/login";
            return;
          }
          setAuthed(true);
          setAuthLoading(false);
        }
      } catch {
        if (!cancelled) {
          window.location.href = "/admin/login";
        }
      }
    }
    check();
    return () => { cancelled = true; };
  }, []);

  const loadAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [s, l, t] = await Promise.all([
        getDashboardStats(),
        getAdminLogs(15),
        getTopTemplates(5),
      ]);
      setStats(s); setLogs(l); setTopTemplates(t);
    } catch (e) { console.error(e); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { if (authed) loadAll(); }, [authed, loadAll]);

  if (authLoading) return (
    <div className="min-h-screen bg-[#0f0608] flex items-center justify-center">
      <div className="text-center">
        <div className="w-20 h-20 bg-white/5 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-2xl shadow-[#722F37]/40 animate-pulse overflow-hidden p-1">
          <img src="/loading-logo.png" alt="Loading..." className="w-full h-full object-contain rounded-xl" />
        </div>
        <Loader2 className="w-5 h-5 text-white/30 animate-spin mx-auto" />
      </div>
    </div>
  );

  const maxUsage = topTemplates.length > 0 ? Math.max(...topTemplates.map(t => t.usageCount), 1) : 1;

  return (
    <div className="min-h-screen bg-[#F7F6F3] flex">
      <AdminSidebar active="/admin" />

      {/* Main content — with top padding on mobile for the fixed topbar */}
      <main className="flex-1 overflow-auto lg:overflow-auto pt-14 lg:pt-0">
        {/* Top bar */}
        <div className="bg-white border-b border-zinc-100 px-4 lg:px-8 py-4 flex items-center justify-between sticky top-0 z-20 shadow-sm">
          <div>
            <h1 className="text-lg lg:text-xl font-extrabold text-[#1a0a0c]">Dashboard</h1>
            <p className="text-[10px] lg:text-xs text-zinc-400 mt-0.5 hidden sm:block">Wish me Invites Admin · Real-time platform stats</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { navigator.clipboard.writeText("https://wishmeinvites.com"); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-xl text-xs font-bold text-zinc-600 transition-all">
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copied!" : "Copy URL"}
            </button>
            <button onClick={loadAll} disabled={refreshing}
              className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-[#722F37] to-[#9B3E47] hover:brightness-110 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-60 shadow-sm">
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">{refreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
          </div>
        </div>

        <div className="p-4 lg:p-8">
          {loading ? (
            <div className="flex items-center justify-center py-32">
              <div className="text-center">
                <Loader2 className="w-10 h-10 text-[#722F37] animate-spin mx-auto mb-3" />
                <p className="text-zinc-400 text-sm font-medium">Loading dashboard...</p>
              </div>
            </div>
          ) : stats ? (
            <>
              {/* ── Quick Actions row ── */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
                {[
                  { href: "/admin/templates",   label: "Templates",   icon: <FileImage className="w-4 h-4" />,  gradient: "from-[#722F37] to-[#B76E79]",  count: stats.totalTemplates },
                  { href: "/admin/invitations", label: "Invitations", icon: <Mail className="w-4 h-4" />,        gradient: "from-[#1a3a5c] to-[#2563a0]",  count: stats.totalInvitations },
                  { href: "/admin/elements",    label: "Elements",    icon: <Layers className="w-4 h-4" />,      gradient: "from-[#1a3a1a] to-[#2d6b2d]",  count: null },
                  { href: "/admin/analytics",   label: "Analytics",   icon: <BarChart3 className="w-4 h-4" />,   gradient: "from-[#2d1a3a] to-[#5a2d7a]",  count: stats.totalCardViews },
                ].map(a => (
                  <Link key={a.href} href={a.href}
                    className={`bg-gradient-to-br ${a.gradient} text-white rounded-2xl p-4 flex flex-col gap-2 hover:brightness-110 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 shadow-sm`}>
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 bg-white/15 rounded-lg flex items-center justify-center">{a.icon}</div>
                      <ChevronRight className="w-4 h-4 opacity-30" />
                    </div>
                    <div>
                      {a.count !== null && <p className="text-2xl font-black tabular-nums">{a.count}</p>}
                      <p className="text-white/70 text-xs font-bold">{a.label}</p>
                    </div>
                  </Link>
                ))}
              </div>

              {/* ── Today stats ── */}
              <div className="flex items-center gap-2 mb-3">
                <Zap className="w-4 h-4 text-[#722F37]" />
                <h2 className="text-xs font-black text-zinc-400 uppercase tracking-widest">Today</h2>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
                <StatCard label="New Invitations" value={stats.todayInvitations}    gradient="bg-gradient-to-br from-[#722F37] to-[#B76E79]" icon={<Plus className="w-4 h-4" />} />
                <StatCard label="Card Views"      value={stats.todayCardViews}      gradient="bg-gradient-to-br from-blue-500 to-blue-600"   icon={<Eye className="w-4 h-4" />} />
                <StatCard label="WhatsApp Clicks" value={stats.todayWhatsappClicks} gradient="bg-gradient-to-br from-emerald-500 to-emerald-600" icon={<MessageSquare className="w-4 h-4" />} />
                <StatCard label="Total QR Scans"  value={stats.totalQrGenerations}  gradient="bg-gradient-to-br from-violet-500 to-violet-600" icon={<QrCode className="w-4 h-4" />} />
              </div>

              {/* ── All time stats ── */}
              <div className="flex items-center gap-2 mb-3">
                <BarChart3 className="w-4 h-4 text-[#722F37]" />
                <h2 className="text-xs font-black text-zinc-400 uppercase tracking-widest">All Time</h2>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
                <StatCard label="Total Invitations" value={stats.totalInvitations}    gradient="bg-gradient-to-br from-[#722F37] to-[#8B3A3A]" icon={<Users className="w-4 h-4" />} />
                <StatCard label="Card Views"         value={stats.totalCardViews}      gradient="bg-gradient-to-br from-blue-600 to-indigo-600"  icon={<Eye className="w-4 h-4" />} />
                <StatCard label="WhatsApp"           value={stats.totalWhatsappClicks} gradient="bg-gradient-to-br from-emerald-600 to-teal-600"  icon={<MessageSquare className="w-4 h-4" />} />
                <StatCard label="Published Templates"value={stats.publishedTemplates}  gradient="bg-gradient-to-br from-amber-500 to-orange-500"  icon={<Globe className="w-4 h-4" />} />
              </div>

              {/* ── Bottom grid ── */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Activity */}
                <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm p-5 lg:col-span-1">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-sm text-[#1a0a0c] flex items-center gap-2">
                      <Activity className="w-4 h-4 text-[#722F37]" />Recent Activity
                    </h3>
                    <span className="text-[10px] text-zinc-300 font-medium">Last {logs.length}</span>
                  </div>
                  {logs.length === 0
                    ? (
                      <div className="text-center py-10">
                        <Sparkles className="w-8 h-8 mx-auto text-zinc-200 mb-2" />
                        <p className="text-zinc-300 text-xs font-medium">No activity yet</p>
                      </div>
                    )
                    : <div>{logs.map(l => <ActivityItem key={l.id} log={l} />)}</div>
                  }
                </div>

                {/* Top Templates */}
                <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-sm text-[#1a0a0c] flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-[#722F37]" />Top Templates
                    </h3>
                    <Link href="/admin/templates" className="text-[10px] text-[#722F37] font-bold hover:underline flex items-center gap-0.5">
                      All <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>
                  {topTemplates.length === 0
                    ? (
                      <div className="text-center py-10">
                        <FileImage className="w-8 h-8 mx-auto text-zinc-200 mb-2" />
                        <p className="text-zinc-300 text-xs font-medium">No templates yet</p>
                      </div>
                    )
                    : (
                      <div className="flex flex-col gap-3">
                        {topTemplates.map((t, i) => (
                          <div key={t.id} className="group">
                            <div className="flex items-center gap-3 mb-1">
                              <span className={`w-5 h-5 rounded-lg text-[10px] font-black flex items-center justify-center flex-shrink-0 ${
                                i === 0 ? "bg-amber-100 text-amber-600" :
                                i === 1 ? "bg-zinc-100 text-zinc-600" :
                                i === 2 ? "bg-orange-50 text-orange-500" : "bg-zinc-50 text-zinc-400"
                              }`}>{i + 1}</span>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold text-zinc-700 truncate">{t.name}</p>
                                <p className="text-[10px] text-zinc-400">{t.usageCount} uses · {t.viewCount} views</p>
                              </div>
                              <Link href={`/editor/${t.id}`} target="_blank"
                                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-zinc-100 rounded-lg transition-all">
                                <ExternalLink className="w-3 h-3 text-zinc-400" />
                              </Link>
                            </div>
                            <UsageBar value={t.usageCount} max={maxUsage} />
                          </div>
                        ))}
                      </div>
                    )
                  }
                </div>

                {/* Platform Stats Pill */}
                <div className="flex flex-col gap-3">
                  <h3 className="font-bold text-sm text-[#1a0a0c] flex items-center gap-2">
                    <Crown className="w-4 h-4 text-[#D4AF37]" />Platform Health
                  </h3>
                  {[
                    { label: "Total Templates",  value: stats.totalTemplates,     max: Math.max(stats.totalTemplates, 1),  color: "from-[#722F37] to-[#B76E79]" },
                    { label: "Published",         value: stats.publishedTemplates, max: Math.max(stats.totalTemplates, 1),  color: "from-emerald-500 to-teal-500" },
                    { label: "Draft",             value: stats.draftTemplates,     max: Math.max(stats.totalTemplates, 1),  color: "from-amber-400 to-orange-400" },
                    { label: "Premium",           value: stats.premiumTemplates,   max: Math.max(stats.totalTemplates, 1),  color: "from-[#D4AF37] to-amber-400" },
                  ].map(item => (
                    <div key={item.label} className="bg-white rounded-xl border border-zinc-100 shadow-sm p-4 flex items-center gap-4 hover:shadow-md transition-all">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1.5">
                          <p className="text-xs font-bold text-zinc-500">{item.label}</p>
                          <p className="text-sm font-black text-[#1a0a0c] tabular-nums">{item.value}</p>
                        </div>
                        <div className="w-full bg-zinc-100 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full bg-gradient-to-r ${item.color} rounded-full transition-all duration-700`}
                            style={{ width: `${Math.round((item.value / item.max) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Site link */}
                  <Link href="https://wishmeinvites.com" target="_blank"
                    className="mt-2 flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-[#1a0a0c] to-[#3d1520] text-white rounded-xl text-xs font-bold hover:brightness-110 transition-all shadow-sm">
                    <Globe className="w-3.5 h-3.5" />
                    View Public Site
                    <ExternalLink className="w-3 h-3 opacity-50" />
                  </Link>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-32 text-zinc-400">
              <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-20" />
              <p className="font-semibold">Could not load stats.</p>
              <button onClick={loadAll} className="mt-4 px-5 py-2 bg-[#722F37] text-white rounded-xl text-sm font-bold hover:brightness-110 transition-all">
                Retry
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
