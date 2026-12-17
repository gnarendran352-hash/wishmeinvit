"use client";

import { useEffect, useState, useCallback } from "react";
import { AdminSidebar } from "../AdminDashboard";
import {
  getSiteConfig,
  updateSiteConfig,
  DEFAULT_SITE_CONFIG,
} from "@/lib/firestore";
import type { SiteConfig, MenuItem, SocialLink } from "@/lib/types";
import { AlertCircle, GripVertical, ArrowUp, ArrowDown, X } from "lucide-react";

// â”€â”€â”€ Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
type Tab = "header" | "footer" | "social";

const SOCIAL_PLATFORMS: { key: string; label: string; placeholder: string }[] = [
  { key: "Instagram", label: "Instagram", placeholder: "https://instagram.com/yourpage" },
  { key: "Facebook", label: "Facebook", placeholder: "https://facebook.com/yourpage" },
  { key: "WhatsApp", label: "WhatsApp", placeholder: "https://wa.me/91XXXXXXXXXX" },
  { key: "YouTube", label: "YouTube", placeholder: "https://youtube.com/@yourchannel" },
  { key: "Pinterest", label: "Pinterest", placeholder: "https://pinterest.com/yourpage" },
];

// â”€â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function newMenuItem(order: number): MenuItem {
  return {
    id: crypto.randomUUID(),
    label: "",
    url: "",
    enabled: true,
    order,
    openInNewTab: false,
  };
}

function swapOrders(items: MenuItem[], indexA: number, indexB: number): MenuItem[] {
  const sorted = [...items].sort((a, b) => a.order - b.order);
  const tmp = sorted[indexA].order;
  sorted[indexA] = { ...sorted[indexA], order: sorted[indexB].order };
  sorted[indexB] = { ...sorted[indexB], order: tmp };
  return sorted;
}

// â”€â”€â”€ Toggle â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
        checked ? "bg-[#722F37]" : "bg-zinc-300"
      }`}
      aria-label={label}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}

// â”€â”€â”€ Menu List Editor â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function MenuEditor({
  items,
  onChange,
}: {
  items: MenuItem[];
  onChange: (items: MenuItem[]) => void;
}) {
  const sorted = [...items].sort((a, b) => a.order - b.order);

  const updateItem = (id: string, field: keyof MenuItem, value: unknown) => {
    onChange(items.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
  };

  const removeItem = (id: string) => {
    onChange(items.filter((it) => it.id !== id));
  };

  const moveUp = (idx: number) => {
    if (idx === 0) return;
    onChange(swapOrders(sorted, idx, idx - 1));
  };

  const moveDown = (idx: number) => {
    if (idx === sorted.length - 1) return;
    onChange(swapOrders(sorted, idx, idx + 1));
  };

  const addItem = () => {
    onChange([...items, newMenuItem(items.length)]);
  };

  return (
    <div className="space-y-3">
      {sorted.length === 0 && (
        <div className="text-center text-zinc-400 text-sm py-8 bg-zinc-50 rounded-xl border border-dashed border-zinc-200">
          No menu items yet. Click "Add Item" to get started.
        </div>
      )}

      {sorted.map((item, idx) => (
        <div
          key={item.id}
          className="flex items-center gap-3 bg-white border border-zinc-100 rounded-xl px-4 py-3 shadow-sm hover:shadow-md transition-shadow group"
        >
          {/* Drag handle (visual only) */}
          <span className="text-zinc-300 cursor-grab select-none text-lg group-hover:text-zinc-400 transition-colors">
            <GripVertical className="w-4 h-4" />
          </span>

          {/* Label */}
          <input
            type="text"
            value={item.label}
            onChange={(e) => updateItem(item.id, "label", e.target.value)}
            placeholder="Label"
            className="flex-1 min-w-0 border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-[#722F37]/30 focus:border-[#722F37] placeholder:text-zinc-300 transition"
          />

          {/* URL */}
          <input
            type="text"
            value={item.url}
            onChange={(e) => updateItem(item.id, "url", e.target.value)}
            placeholder="URL (e.g. /templates)"
            className="flex-[2] min-w-0 border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-[#722F37]/30 focus:border-[#722F37] placeholder:text-zinc-300 transition"
          />

          {/* New Tab */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] text-zinc-400 leading-none">New tab</span>
            <Toggle
              checked={!!item.openInNewTab}
              onChange={(v) => updateItem(item.id, "openInNewTab", v)}
              label="Open in new tab"
            />
          </div>

          {/* Enabled */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] text-zinc-400 leading-none">Visible</span>
            <Toggle
              checked={item.enabled}
              onChange={(v) => updateItem(item.id, "enabled", v)}
              label="Enable item"
            />
          </div>

          {/* Move up/down */}
          <div className="flex flex-col gap-1">
            <button
              onClick={() => moveUp(idx)}
              disabled={idx === 0}
              className="w-6 h-6 rounded flex items-center justify-center text-zinc-400 hover:text-[#722F37] hover:bg-zinc-50 disabled:opacity-30 disabled:cursor-not-allowed transition text-xs"
              title="Move up"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
            <button
              onClick={() => moveDown(idx)}
              disabled={idx === sorted.length - 1}
              className="w-6 h-6 rounded flex items-center justify-center text-zinc-400 hover:text-[#722F37] hover:bg-zinc-50 disabled:opacity-30 disabled:cursor-not-allowed transition text-xs"
              title="Move down"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
          </div>

          {/* Delete */}
          <button
            onClick={() => removeItem(item.id)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-300 hover:text-red-500 hover:bg-red-50 transition"
            title="Delete"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}

      <button
        onClick={addItem}
        className="w-full py-2.5 rounded-xl border-2 border-dashed border-zinc-200 text-sm font-medium text-zinc-500 hover:border-[#722F37] hover:text-[#722F37] transition-colors"
      >
        + Add Menu Item
      </button>
    </div>
  );
}

// â”€â”€â”€ Social Editor â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function SocialEditor({
  links,
  onChange,
}: {
  links: SocialLink[];
  onChange: (links: SocialLink[]) => void;
}) {
  const getLink = (key: string): SocialLink =>
    links.find((l) => l.platform === key) ?? {
      platform: key,
      url: "",
      enabled: false,
      icon: key.toLowerCase(),
    };

  const updateLink = (key: string, field: keyof SocialLink, value: unknown) => {
    const existing = links.find((l) => l.platform === key);
    if (existing) {
      onChange(
        links.map((l) => (l.platform === key ? { ...l, [field]: value } : l))
      );
    } else {
      onChange([...links, { ...getLink(key), [field]: value }]);
    }
  };

  return (
    <div className="space-y-3">
      {SOCIAL_PLATFORMS.map(({ key, label, placeholder }) => {
        const link = getLink(key);
        return (
          <div
            key={key}
            className="flex items-center gap-4 bg-white border border-zinc-100 rounded-xl px-4 py-3 shadow-sm hover:shadow-md transition-shadow"
          >
            <span className="w-24 font-medium text-zinc-700 text-sm flex-shrink-0">
              {label}
            </span>
            <input
              type="url"
              value={link.url}
              onChange={(e) => updateLink(key, "url", e.target.value)}
              placeholder={placeholder}
              className="flex-1 border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-[#722F37]/30 focus:border-[#722F37] placeholder:text-zinc-300 transition"
            />
            <div className="flex flex-col items-center gap-1">
              <span className="text-[10px] text-zinc-400 leading-none">Active</span>
              <Toggle
                checked={link.enabled}
                onChange={(v) => updateLink(key, "enabled", v)}
                label={`Enable ${label}`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// â”€â”€â”€ Page â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export default function MenuManagerPage() {
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [activeTab, setActiveTab] = useState<Tab>("header");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSiteConfig()
      .then((c) => setConfig(c ?? DEFAULT_SITE_CONFIG))
      .catch(() => setError("Failed to load configuration"))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = useCallback(async () => {
    setSaving(true);
    setError(null);
    try {
      await updateSiteConfig(config);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Save failed. Check console for details.";
      setError(msg);
      console.error("Menu Manager save error:", e);
    } finally {
      setSaving(false);
    }
  }, [config]);

  const tabs: { id: Tab; label: string }[] = [
    { id: "header", label: "Header Menu" },
    { id: "footer", label: "Footer Links" },
    { id: "social", label: "Social Media" },
  ];

  return (
    <div className="min-h-screen bg-[#F7F6F3] flex">
      <AdminSidebar active="/admin/menu-manager" />

      <main className="flex-1 overflow-auto pt-14 lg:pt-0">
        {/* Page header */}
        <div className="sticky top-14 lg:top-0 z-20 bg-[#F7F6F3]/90 backdrop-blur border-b border-zinc-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-zinc-900">Menu Manager</h1>
            <p className="text-sm text-zinc-400 mt-0.5">
              Manage your site navigation and social links
            </p>
          </div>
          <button
            onClick={handleSave}
            disabled={saving || loading}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 shadow-sm ${
              saved
                ? "bg-emerald-500 text-white"
                : "bg-[#722F37] text-white hover:bg-[#5a2129] disabled:opacity-60"
            }`}
          >
            {saved ? "âœ“ Saved!" : saving ? "Saving..." : "Save Changes"}
          </button>
        </div>

        <div className="p-6 max-w-4xl mx-auto">
          {/* Error banner */}
          {error && (
            <div className="mb-4 flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
              <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-600 text-lg leading-none">&times;</button>
            </div>
          )}
          {/* Tabs */}
          <div className="flex gap-1 bg-white rounded-xl p-1 shadow-sm border border-zinc-100 mb-6 w-fit">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? "bg-[#722F37] text-white shadow-sm"
                    : "text-zinc-500 hover:text-zinc-800 hover:bg-zinc-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Loading */}
          {loading ? (
            <div className="flex items-center justify-center py-24">
              <div className="flex flex-col items-center gap-4 text-zinc-400">
                <div className="w-10 h-10 rounded-full border-2 border-[#722F37] border-t-transparent animate-spin" />
                <span className="text-sm">Loading configuration...</span>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-zinc-100 p-6">
              {activeTab === "header" && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-semibold text-zinc-800">
                      Header Navigation
                    </h2>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      These links appear in the top navigation bar.
                    </p>
                  </div>
                  <MenuEditor
                    items={config.headerMenu ?? []}
                    onChange={(items) =>
                      setConfig((c) => ({ ...c, headerMenu: items }))
                    }
                  />
                </div>
              )}

              {activeTab === "footer" && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-semibold text-zinc-800">
                      Footer Links
                    </h2>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      These links appear in the site footer.
                    </p>
                  </div>
                  <MenuEditor
                    items={config.footerLinks ?? []}
                    onChange={(items) =>
                      setConfig((c) => ({ ...c, footerLinks: items }))
                    }
                  />
                </div>
              )}

              {activeTab === "social" && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-semibold text-zinc-800">
                      Social Media Links
                    </h2>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Add your social profiles. Toggle each to show or hide.
                    </p>
                  </div>
                  <SocialEditor
                    links={config.socialLinks ?? []}
                    onChange={(links) =>
                      setConfig((c) => ({ ...c, socialLinks: links }))
                    }
                  />
                </div>
              )}
            </div>
          )}

          {/* Bottom save */}
          <div className="mt-6 flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving || loading}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm transition-all duration-200 shadow-sm ${
                saved
                  ? "bg-emerald-500 text-white"
                  : "bg-[#722F37] text-white hover:bg-[#5a2129] disabled:opacity-60"
              }`}
            >
              {saved ? "âœ“ Saved!" : saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

