"use client";
import React, { useEffect, useState, useCallback } from "react";
import {
  Loader2, Eye, MessageSquare, QrCode, Download,
  TrendingUp, Activity, RefreshCw, Smartphone, Monitor, Info,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell,
} from "recharts";
import {
  getAllAnalyticsEvents, getTopTemplates, getDashboardStats,
} from "@/lib/api";
import type { AnalyticsEvent } from "@/lib/adminTypes";
import type { DashboardStats } from "@/lib/adminTypes";
import { AdminSidebar } from "../AdminDashboard";

const PIE_COLORS = ["#722F37", "#D4AF37", "#B76E79", "#4F46E5", "#059669", "#F97316"];
const DEVICE_COLORS: Record<string, string> = {
  mobile:  "#722F37",
  desktop: "#D4AF37",
  tablet:  "#B76E79",
  server:  "#94a3b8",
};

const EVENT_META: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  card_view:        { label: "Card Views",    color: "text-blue-600",    bg: "bg-blue-50",    icon: <Eye className="w-4 h-4" /> },
  whatsapp_click:   { label: "WhatsApp",      color: "text-emerald-600", bg: "bg-emerald-50", icon: <MessageSquare className="w-4 h-4" /> },
  qr_generate:      { label: "QR Scans",      color: "text-purple-600",  bg: "bg-purple-50",  icon: <QrCode className="w-4 h-4" /> },
  template_save:    { label: "Saves",         color: "text-[#722F37]",   bg: "bg-rose-50",    icon: <TrendingUp className="w-4 h-4" /> },
  template_download:{ label: "Downloads",     color: "text-orange-600",  bg: "bg-orange-50",  icon: <Download className="w-4 h-4" /> },
  save_failed:      { label: "Save Failures", color: "text-red-600",     bg: "bg-red-50",     icon: <Activity className="w-4 h-4" /> },
  campaign_open:    { label: "Campaigns",     color: "text-indigo-600",  bg: "bg-indigo-50",  icon: <MessageSquare className="w-4 h-4" /> },
};

function fmtTime(ts: AnalyticsEvent["timestamp"]) {
  if (!ts) return "-";
  return new Date((ts as unknown as { seconds: number }).seconds * 1000)
    .toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" });
}

/** Group events by date (last 7 days) for line chart */
function groupByDate(events: AnalyticsEvent[]): { date: string; count: number }[] {
  const counts: Record<string, number> = {};
  const now = Date.now();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now - i * 86400000);
    const key = d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
    counts[key] = 0;
  }
  events.forEach(ev => {
    if (!ev.timestamp) return;
    const d = new Date((ev.timestamp as unknown as { seconds: number }).seconds * 1000);
    const key = d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
    if (key in counts) counts[key] = (counts[key] || 0) + 1;
  });
  return Object.entries(counts).map(([date, count]) => ({ date, count }));
}

/** Group TODAY's events by hour (0–23) */
function groupByHourToday(events: AnalyticsEvent[]): { hour: string; views: number; saves: number; whatsapp: number }[] {
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const result: { hour: string; views: number; saves: number; whatsapp: number }[] = [];
  for (let h = 0; h < 24; h++) {
    result.push({ hour: `${h.toString().padStart(2, "0")}:00`, views: 0, saves: 0, whatsapp: 0 });
  }
  events.forEach(ev => {
    if (!ev.timestamp) return;
    const ts = (ev.timestamp as unknown as { seconds: number }).seconds * 1000;
    if (ts < todayStart.getTime()) return;
    const h = new Date(ts).getHours();
    if (ev.eventType === "card_view")      result[h].views++;
    if (ev.eventType === "template_save")  result[h].saves++;
    if (ev.eventType === "whatsapp_click") result[h].whatsapp++;
  });
  const currentHour = new Date().getHours();
  return result.slice(0, currentHour + 1);
}

/** Group events by week (last 8 weeks), month (last 12 months), or year (last 3 years) */
function groupByPeriod(events: AnalyticsEvent[], period: "week" | "month" | "year") {
  const now = Date.now();
  const buckets: Record<string, number> = {};

  if (period === "week") {
    for (let i = 7; i >= 0; i--) {
      const d = new Date(now - i * 7 * 86400000);
      const weekNum = Math.ceil(d.getDate() / 7);
      const key = `W${weekNum} ${d.toLocaleString("en-IN", { month: "short" })}`;
      buckets[key] = 0;
    }
    events.forEach(ev => {
      if (!ev.timestamp) return;
      const d = new Date((ev.timestamp as unknown as { seconds: number }).seconds * 1000);
      if (now - d.getTime() > 8 * 7 * 86400000) return;
      const weekNum = Math.ceil(d.getDate() / 7);
      const key = `W${weekNum} ${d.toLocaleString("en-IN", { month: "short" })}`;
      if (key in buckets) buckets[key] = (buckets[key] || 0) + 1;
    });
  } else if (period === "month") {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now);
      d.setMonth(d.getMonth() - i);
      const key = d.toLocaleString("en-IN", { month: "short", year: "2-digit" });
      buckets[key] = 0;
    }
    events.forEach(ev => {
      if (!ev.timestamp) return;
      const d = new Date((ev.timestamp as unknown as { seconds: number }).seconds * 1000);
      const key = d.toLocaleString("en-IN", { month: "short", year: "2-digit" });
      if (key in buckets) buckets[key] = (buckets[key] || 0) + 1;
    });
  } else {
    for (let i = 2; i >= 0; i--) {
      const key = String(new Date().getFullYear() - i);
      buckets[key] = 0;
    }
    events.forEach(ev => {
      if (!ev.timestamp) return;
      const d = new Date((ev.timestamp as unknown as { seconds: number }).seconds * 1000);
      const key = String(d.getFullYear());
      if (key in buckets) buckets[key] = (buckets[key] || 0) + 1;
    });
  }
  return Object.entries(buckets).map(([label, total]) => ({ label, total }));
}

/** Count events within a time window */
function countInWindow(events: AnalyticsEvent[], msAgo: number) {
  const cutoff = Date.now() - msAgo;
  return events.filter(ev => {
    if (!ev.timestamp) return false;
    return (ev.timestamp as unknown as { seconds: number }).seconds * 1000 >= cutoff;
  }).length;
}


/** Custom pie label — shows name + % directly on slice */
const renderPieLabel = ({ name, percent }: { name?: string; percent?: number }) =>
  (percent ?? 0) > 0.05 ? `${name ?? ""} ${((percent ?? 0) * 100).toFixed(0)}%` : "";

export default function AnalyticsAdmin() {
  const [authed,      setAuthed]      = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [events,      setEvents]      = useState<AnalyticsEvent[]>([]);
  const [topTpls,     setTopTpls]     = useState<{ id: string; name: string; usageCount: number; viewCount: number }[]>([]);
  const [stats,       setStats]       = useState<DashboardStats | null>(null);
  const [loading,     setLoading]     = useState(true);
  const [filterType,  setFilterType]  = useState("all");
  const [tooltip,     setTooltip]     = useState<string | null>(null);
  const [periodView,  setPeriodView]  = useState<"week"|"month"|"year">("month");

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
          setAuthed(true); setAuthLoading(false);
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

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [allEvents, templates, dashStats] = await Promise.all([
        getAllAnalyticsEvents(500),
        getTopTemplates(10),
        getDashboardStats(),
      ]);
      setEvents(allEvents);
      setTopTpls(templates);
      setStats(dashStats);
    } catch (e) { console.error("Analytics load error:", e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (authed) load(); }, [authed, load]);

  if (authLoading) return (
    <div className="min-h-screen bg-[#0f0608] flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin" />
    </div>
  );

  const counts: Record<string, number> = {};
  events.forEach(e => { counts[e.eventType] = (counts[e.eventType] || 0) + 1; });

  const displayed = filterType === "all" ? events : events.filter(e => e.eventType === filterType);

  const cardViewTrend  = groupByDate(events.filter(e => e.eventType === "card_view"));
  const saveTrend      = groupByDate(events.filter(e => e.eventType === "template_save"));
  const waTrend        = groupByDate(events.filter(e => e.eventType === "whatsapp_click"));
  const combinedTrend  = cardViewTrend.map((d, i) => ({
    date: d.date,
    "Card Views": d.count,
    "Saves":      saveTrend[i]?.count || 0,
    "WhatsApp":   waTrend[i]?.count || 0,
  }));

  const hourlyToday = groupByHourToday(events);
  const todayTotal  = hourlyToday.reduce((s, r) => s + r.views + r.saves + r.whatsapp, 0);
  const weekTotal   = countInWindow(events, 7 * 86400000);
  const monthTotal  = countInWindow(events, 30 * 86400000);
  const yearTotal   = countInWindow(events, 365 * 86400000);
  const periodData  = groupByPeriod(events, periodView);

  const deviceData = (() => {
    const d: Record<string, number> = {};
    events.forEach(e => { d[e.deviceType] = (d[e.deviceType] || 0) + 1; });
    return Object.entries(d).map(([name, value]) => ({ name, value }));
  })();

  const eventDistribution = Object.entries(EVENT_META).map(([key, meta]) => ({
    name: meta.label, value: counts[key] || 0,
  })).filter(e => e.value > 0);

  const KPI_CARDS = [
    {
      label: "Total Invitations",
      value: stats?.totalInvitations ?? "—",
      icon: <TrendingUp className="w-5 h-5" />,
      color: "text-[#722F37]", bg: "bg-rose-50",
      explain: "Total number of wedding invitation cards created and saved by users through the editor.",
    },
    {
      label: "Card Views",
      value: stats?.totalCardViews ?? "—",
      icon: <Eye className="w-5 h-5" />,
      color: "text-blue-600", bg: "bg-blue-50",
      explain: "Counted each time a guest opens a shared invitation card URL (/card/...). One person opening it 3 times = 3 views.",
    },
    {
      label: "WhatsApp Clicks",
      value: stats?.totalWhatsappClicks ?? "—",
      icon: <MessageSquare className="w-5 h-5" />,
      color: "text-emerald-600", bg: "bg-emerald-50",
      explain: "Counted each time someone taps the WhatsApp share button on the card view page.",
    },
    {
      label: "QR Scans",
      value: stats?.totalQrGenerations ?? "—",
      icon: <QrCode className="w-5 h-5" />,
      color: "text-purple-600", bg: "bg-purple-50",
      explain: "Counted each time a QR code is generated for an invitation. Each 'Generate QR' button click = 1 scan event.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F6F3] flex" onClick={() => setTooltip(null)}>
      <AdminSidebar active="/admin/analytics" />
      <main className="flex-1 overflow-auto pt-14 lg:pt-0">
        {/* Top bar */}
        <div className="bg-white border-b border-zinc-100 px-4 lg:px-8 py-4 flex items-center justify-between sticky top-0 z-20 shadow-sm">
          <div>
            <h1 className="text-lg lg:text-xl font-extrabold text-[#1a0a0c]">Analytics</h1>
            <p className="text-xs text-zinc-400 mt-0.5 hidden sm:block">
              Real-time event tracking &middot; {events.length} total events &middot; {todayTotal} today
            </p>
          </div>
          <button onClick={load} disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-[#722F37] to-[#9B3E47] text-white rounded-xl text-xs font-bold transition-all disabled:opacity-60 shadow-sm hover:brightness-110">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">{loading ? "Loading..." : "Refresh"}</span>
          </button>
        </div>

        <div className="p-4 lg:p-8">
          {/* ── KPI Cards ── */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {KPI_CARDS.map(c => (
              <div key={c.label} className="bg-white rounded-2xl p-4 border border-zinc-100 shadow-sm relative">
                <div className="flex items-start justify-between mb-3">
                  <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider leading-tight pr-6">{c.label}</p>
                  <button
                    className="absolute top-3 right-3 text-zinc-300 hover:text-zinc-500 transition-colors"
                    onClick={e => { e.stopPropagation(); setTooltip(tooltip === c.label ? null : c.label); }}
                    title="How is this calculated?">
                    <Info className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className={`text-3xl font-extrabold ${c.color}`}>
                  {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : c.value}
                </p>
                <div className={`absolute top-3 right-9 w-8 h-8 ${c.bg} rounded-lg flex items-center justify-center ${c.color} opacity-0`} />
                {/* Tooltip */}
                {tooltip === c.label && (
                  <div className="absolute top-full left-0 mt-2 z-30 bg-[#1a0a0c] text-white text-xs rounded-xl p-3 w-64 shadow-2xl leading-relaxed"
                    onClick={e => e.stopPropagation()}>
                    <p className="font-bold text-[#D4AF37] mb-1">How calculated:</p>
                    <p>{c.explain}</p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* ── Event Summary Pills ── */}
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-6">
            {(["card_view","whatsapp_click","qr_generate","template_save","template_download","save_failed"] as const).map(type => {
              const meta = EVENT_META[type];
              return (
                <div key={type} className="bg-white rounded-2xl p-4 border border-zinc-100 shadow-sm text-center">
                  <div className={`w-9 h-9 ${meta.bg} rounded-xl flex items-center justify-center mx-auto mb-2 ${meta.color}`}>{meta.icon}</div>
                  <p className={`text-2xl font-extrabold ${meta.color}`}>{counts[type] || 0}</p>
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mt-0.5 leading-tight">{meta.label}</p>
                </div>
              );
            })}
          </div>

          {/* ── Period Visitor Totals ── */}
          <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm p-5 mb-6">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#1a0a0c]">Total Visitors by Period</h2>
                <p className="text-xs text-zinc-400 mt-0.5">All event types combined. Tap a period to change the chart view.</p>
              </div>
              <div className="flex gap-1.5">
                {(["week","month","year"] as const).map(p => (
                  <button key={p} onClick={() => setPeriodView(p)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                      periodView === p ? "bg-[#722F37] text-white" : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
                    }`}>{p}ly</button>
                ))}
              </div>
            </div>
            {/* Summary badges */}
            <div className="grid grid-cols-3 gap-3 mb-5">
              {[
                { label: "This Week",  value: weekTotal,  color: "text-blue-600",  bg: "bg-blue-50",    desc: "Last 7 days" },
                { label: "This Month", value: monthTotal, color: "text-[#722F37]", bg: "bg-rose-50",   desc: "Last 30 days" },
                { label: "This Year",  value: yearTotal,  color: "text-emerald-600", bg: "bg-emerald-50", desc: "Last 365 days" },
              ].map(b => (
                <div key={b.label} className={`${b.bg} rounded-xl p-3 text-center`}>
                  <p className={`text-2xl font-extrabold ${b.color}`}>{loading ? "—" : b.value}</p>
                  <p className="text-xs font-bold text-zinc-500 mt-0.5">{b.label}</p>
                  <p className="text-[10px] text-zinc-400">{b.desc}</p>
                </div>
              ))}
            </div>
            {/* Period chart */}
            {loading ? (
              <div className="h-48 flex items-center justify-center"><Loader2 className="w-6 h-6 text-[#722F37] animate-spin" /></div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={periodData} barSize={periodView === "year" ? 40 : 14}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f4" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: "1px solid #f1f5f9", fontSize: 12 }}
                    formatter={(v) => [`${v} events`, "Total Visitors"]}
                  />
                  <Bar dataKey="total" name="Total Visitors" radius={[4,4,0,0]}
                    fill="url(#periodGrad)" />
                  <defs>
                    <linearGradient id="periodGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#722F37" />
                      <stop offset="100%" stopColor="#B76E79" />
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm p-6 mb-6">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-sm font-bold text-[#1a0a0c]">Today&apos;s Visitors by Hour</h2>
              <span className="text-xs text-zinc-400 bg-zinc-50 px-2 py-1 rounded-lg font-medium">
                {new Date().toLocaleDateString("en-IN", { dateStyle: "full" })}
              </span>
            </div>
            <p className="text-xs text-zinc-400 mb-4">
              Hourly breakdown of card views, saves and WhatsApp clicks from midnight to now.
              Each bar = events that occurred in that hour window.
            </p>
            {loading ? (
              <div className="h-52 flex items-center justify-center"><Loader2 className="w-6 h-6 text-[#722F37] animate-spin" /></div>
            ) : hourlyToday.length === 0 ? (
              <div className="h-52 flex flex-col items-center justify-center text-zinc-300 gap-2">
                <Activity className="w-8 h-8" />
                <p className="text-sm font-medium">No activity recorded today yet</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={hourlyToday} barSize={8}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f4" />
                  <XAxis dataKey="hour" tick={{ fontSize: 10, fill: "#94a3b8" }} interval={2} />
                  <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #f1f5f9", fontSize: 12 }} />
                  <Bar dataKey="views"    fill="#3b82f6" radius={[3,3,0,0]} name="Card Views" />
                  <Bar dataKey="saves"    fill="#722F37" radius={[3,3,0,0]} name="Saves" />
                  <Bar dataKey="whatsapp" fill="#059669" radius={[3,3,0,0]} name="WhatsApp" />
                </BarChart>
              </ResponsiveContainer>
            )}
            <div className="flex items-center gap-4 mt-3 justify-center">
              {[["#3b82f6","Card Views"],["#722F37","Saves"],["#059669","WhatsApp"]].map(([color, label]) => (
                <div key={label} className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-sm" style={{ background: color }} />
                  <span className="text-xs text-zinc-500 font-medium">{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Charts Row 1: 7-Day Trend + Device Distribution ── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* 7-day trend */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-zinc-100 shadow-sm p-6">
              <h2 className="text-sm font-bold text-[#1a0a0c] mb-1">7-Day Activity Trend</h2>
              <p className="text-xs text-zinc-400 mb-4">Events grouped by calendar day for the past 7 days.</p>
              {loading ? (
                <div className="h-52 flex items-center justify-center"><Loader2 className="w-6 h-6 text-[#722F37] animate-spin" /></div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={combinedTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f4" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} allowDecimals={false} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #f1f5f9", fontSize: 12 }} />
                    <Line type="monotone" dataKey="Card Views" stroke="#3b82f6" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="Saves"      stroke="#722F37" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="WhatsApp"   stroke="#059669" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              )}
              <div className="flex items-center gap-4 mt-3 justify-center">
                {[["#3b82f6","Card Views"],["#722F37","Saves"],["#059669","WhatsApp"]].map(([color, label]) => (
                  <div key={label} className="flex items-center gap-1.5">
                    <div className="w-3 h-1 rounded-full" style={{ background: color }} />
                    <span className="text-xs text-zinc-500 font-medium">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Device distribution — fixed label cutoff */}
            <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm p-6">
              <h2 className="text-sm font-bold text-[#1a0a0c] mb-1">Device Distribution</h2>
              <p className="text-xs text-zinc-400 mb-1">
                Detected from <code className="text-[10px] bg-zinc-100 px-1 rounded">navigator.userAgent</code>:
                &ldquo;Mobi/Android&rdquo; = Mobile, &ldquo;iPad/Tablet&rdquo; = Tablet, else = Desktop.
              </p>
              {loading ? (
                <div className="h-52 flex items-center justify-center"><Loader2 className="w-6 h-6 text-[#722F37] animate-spin" /></div>
              ) : deviceData.length === 0 ? (
                <div className="h-52 flex items-center justify-center text-zinc-300 text-sm">No device data yet</div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie
                        data={deviceData} dataKey="value" nameKey="name"
                        cx="50%" cy="50%" outerRadius={70} innerRadius={30}
                        label={renderPieLabel} labelLine={false}
                        style={{ fontSize: 10, fontWeight: 700 }}>
                        {deviceData.map((entry, i) => (
                          <Cell key={i} fill={DEVICE_COLORS[entry.name] || PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #f1f5f9", fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Custom legend — no truncation */}
                  <div className="flex flex-col gap-1.5 mt-2">
                    {deviceData.map((entry, i) => {
                      const total = deviceData.reduce((s, d) => s + d.value, 0);
                      const pct = total > 0 ? ((entry.value / total) * 100).toFixed(1) : "0";
                      return (
                        <div key={i} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-1.5">
                            <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{ background: DEVICE_COLORS[entry.name] || PIE_COLORS[i % PIE_COLORS.length] }} />
                            <span className="capitalize font-semibold text-zinc-700">{entry.name}</span>
                          </div>
                          <span className="text-zinc-400 font-medium">{entry.value} ({pct}%)</span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* ── Charts Row 2: Top Templates + Event Distribution ── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-zinc-100 shadow-sm p-6">
              <h2 className="text-sm font-bold text-[#1a0a0c] mb-1">Top Templates by Usage</h2>
              <p className="text-xs text-zinc-400 mb-4">
                Usage = times a user saved/submitted an invitation using that template. Views = editor page opens.
              </p>
              {loading ? (
                <div className="h-52 flex items-center justify-center"><Loader2 className="w-6 h-6 text-[#722F37] animate-spin" /></div>
              ) : topTpls.length === 0 ? (
                <div className="h-52 flex items-center justify-center text-zinc-300 text-sm">No template data yet. Import templates first.</div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={topTpls.slice(0,8).map(t => ({ name: t.name.split(" ").slice(0,2).join(" "), uses: t.usageCount, views: t.viewCount }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f4" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} allowDecimals={false} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #f1f5f9", fontSize: 12 }} />
                    <Bar dataKey="uses"  fill="#722F37" radius={[4,4,0,0]} name="Usages" />
                    <Bar dataKey="views" fill="#D4AF37" radius={[4,4,0,0]} name="Views" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm p-6">
              <h2 className="text-sm font-bold text-[#1a0a0c] mb-1">Event Distribution</h2>
              <p className="text-xs text-zinc-400 mb-4">All-time breakdown of every event type tracked.</p>
              {loading ? (
                <div className="h-52 flex items-center justify-center"><Loader2 className="w-6 h-6 text-[#722F37] animate-spin" /></div>
              ) : eventDistribution.length === 0 ? (
                <div className="h-52 flex items-center justify-center text-zinc-300 text-sm">No events yet</div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie data={eventDistribution} dataKey="value" nameKey="name"
                        cx="50%" cy="50%" outerRadius={70} innerRadius={30}
                        label={renderPieLabel} labelLine={false}
                        style={{ fontSize: 10, fontWeight: 700 }}>
                        {eventDistribution.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #f1f5f9", fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex flex-col gap-1 mt-2">
                    {eventDistribution.map((e, i) => (
                      <div key={i} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5">
                          <div className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                          <span className="text-zinc-600 font-medium truncate max-w-[120px]">{e.name}</span>
                        </div>
                        <span className="text-zinc-400 font-semibold">{e.value}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* ── Recent Events Log ── */}
          <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between flex-wrap gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#1a0a0c] flex items-center gap-2">
                  <Activity className="w-4 h-4 text-zinc-400" />Recent Events ({displayed.length})
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Every user interaction is logged here automatically. Stored in the analytics database.
                </p>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(["all","card_view","whatsapp_click","qr_generate","template_save","save_failed","campaign_open"] as const).map(t => (
                  <button key={t} onClick={() => setFilterType(t)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide transition-all ${
                      filterType === t ? "bg-[#722F37] text-white" : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
                    }`}>{t.replace(/_/g, " ")}</button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12"><Loader2 className="w-6 h-6 text-[#722F37] animate-spin" /></div>
            ) : displayed.length === 0 ? (
              <div className="text-center py-12 text-zinc-400">
                <Activity className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm font-medium">No events yet — they appear here as users interact with the site</p>
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
                <table className="w-full">
                  <thead className="sticky top-0 bg-zinc-50 border-b border-zinc-100">
                    <tr>
                      {["Event","ID","Device","Browser","Time"].map(h => (
                        <th key={h} className="text-left px-4 py-2.5 text-[10px] font-bold text-zinc-400 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {displayed.slice(0, 200).map((ev, i) => {
                      const meta = EVENT_META[ev.eventType];
                      return (
                        <tr key={i} className="border-b border-zinc-50 hover:bg-zinc-50/50 transition-colors">
                          <td className="px-4 py-2.5">
                            <div className={`flex items-center gap-2 ${meta?.color || "text-zinc-500"}`}>
                              {meta?.icon || <Activity className="w-3.5 h-3.5" />}
                              <span className="text-xs font-semibold">{ev.eventType.replace(/_/g, " ")}</span>
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-xs text-zinc-400 font-mono max-w-[90px] truncate">
                            {ev.invitationId || ev.templateId || "-"}
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-1 text-xs text-zinc-400">
                              {ev.deviceType === "mobile" ? <Smartphone className="w-3 h-3" /> : <Monitor className="w-3 h-3" />}
                              <span className="capitalize">{ev.deviceType}</span>
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-xs text-zinc-400">{ev.browser}</td>
                          <td className="px-4 py-2.5 text-xs text-zinc-400">{fmtTime(ev.timestamp)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
