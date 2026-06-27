"use client";

import React, { useState } from "react";
import {
  X, Check, Copy, Eye, Download, Share2, MessageSquare,
  ExternalLink, Info, ChevronLeft, Loader2, Phone, Mail,
} from "lucide-react";

export interface ShareCenterProps {
  publicUrl: string;
  invitationId: string;
  previewDataUrl: string;
  onClose: () => void;
}

export function ShareCenter({ publicUrl, invitationId, previewDataUrl, onClose }: ShareCenterProps) {
  const [panel,       setPanel]      = useState<"main" | "download" | "share">("main");
  const [copied,      setCopied]     = useState(false);
  const [downloading, setDownloading]= useState(false);

  /* ---------- helpers ---------- */
  const copyLink = () => {
    navigator.clipboard.writeText(publicUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const handleViewCard  = () => window.open(publicUrl, "_blank", "noopener,noreferrer");

  const handleCampaign  = () => {
    onClose();
    setTimeout(() => { window.location.href = `/share/${invitationId}`; }, 100);
  };

  const downloadBlob = (dataUrl: string, filename: string) => {
    try {
      const [header, b64] = dataUrl.split(",");
      const mime = header.split(":")[1].split(";")[0];
      const bytes = atob(b64);
      const ab = new ArrayBuffer(bytes.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < bytes.length; i++) ia[i] = bytes.charCodeAt(i);
      const blob = new Blob([ab], { type: mime });
      const url  = URL.createObjectURL(blob);
      const a    = Object.assign(document.createElement("a"), { href: url, download: filename });
      document.body.appendChild(a); a.click();
      document.body.removeChild(a); URL.revokeObjectURL(url);
    } catch { window.open(dataUrl, "_blank"); }
  };

  const downloadJPG = () => { if (previewDataUrl) downloadBlob(previewDataUrl, "wedding-invitation.jpg"); };

  const downloadPNG = () => {
    if (!previewDataUrl) return;
    setDownloading(true);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.width; c.height = img.height;
      c.getContext("2d")!.drawImage(img, 0, 0);
      c.toBlob((blob) => {
        if (!blob) { setDownloading(false); return; }
        const url = URL.createObjectURL(blob);
        const a   = Object.assign(document.createElement("a"), { href: url, download: "wedding-invitation.png" });
        document.body.appendChild(a); a.click();
        document.body.removeChild(a); URL.revokeObjectURL(url);
        setDownloading(false);
      }, "image/png");
    };
    img.onerror = () => setDownloading(false);
    img.src = previewDataUrl;
  };

  /* ---------- share options ---------- */
  const SHARE_OPTIONS: { label: string; icon: React.ReactNode; color: string; action: () => void }[] = [
    {
      label: "WhatsApp",
      icon: <MessageSquare className="w-4 h-4" />,
      color: "bg-green-50 border-green-200 text-green-800",
      action: () => window.open(
        "https://wa.me/?text=" + encodeURIComponent("You are invited! View our wedding invitation:\n" + publicUrl),
        "_blank"
      ),
    },
    {
      label: "Email",
      icon: <Mail className="w-4 h-4" />,
      color: "bg-blue-50 border-blue-200 text-blue-700",
      action: () => window.open(
        "mailto:?subject=" + encodeURIComponent("Wedding Invitation") +
        "&body=" + encodeURIComponent("Dear Friend,\n\nYou are invited to our wedding!\n\n" + publicUrl + "\n\nWith Love")
      ),
    },
    {
      label: "SMS",
      icon: <Phone className="w-4 h-4" />,
      color: "bg-purple-50 border-purple-200 text-purple-700",
      action: () => window.open("sms:?body=" + encodeURIComponent("You are invited to our wedding! " + publicUrl)),
    },
    {
      label: "Facebook",
      icon: <Share2 className="w-4 h-4" />,
      color: "bg-sky-50 border-sky-200 text-sky-700",
      action: () => window.open(
        "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(publicUrl),
        "_blank"
      ),
    },
    {
      label: "X / Twitter",
      icon: <ExternalLink className="w-4 h-4" />,
      color: "bg-zinc-50 border-zinc-200 text-zinc-700",
      action: () => window.open(
        "https://twitter.com/intent/tweet?url=" + encodeURIComponent(publicUrl) +
        "&text=" + encodeURIComponent("We are getting married! View our invitation"),
        "_blank"
      ),
    },
    {
      label: copied ? "Copied!" : "Copy Link",
      icon: copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />,
      color: copied
        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
        : "bg-zinc-50 border-zinc-200 text-zinc-700",
      action: copyLink,
    },
  ];

  const TITLES = { main: "Invitation Saved!", download: "Download Card", share: "Share Invitation" };
  const SUBS   = { main: "Your public link is ready", download: "Choose your format", share: "Pick a platform" };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md border border-[#D4AF37]/20 overflow-hidden max-h-[92vh] sm:max-h-[90vh] overflow-y-auto"
        style={{ animation: "slideUp 0.3s ease-out" }}
      >

        {/* ---- Header ---- */}
        <div className="bg-gradient-to-r from-[#722F37] to-[#8B3A43] px-6 py-5 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {panel !== "main" ? (
                <button onClick={() => setPanel("main")} className="p-1.5 hover:bg-white/15 rounded-full transition-colors">
                  <ChevronLeft className="w-5 h-5" />
                </button>
              ) : (
                <div className="w-9 h-9 bg-emerald-400 rounded-full flex items-center justify-center shadow-md flex-shrink-0">
                  <Check className="w-5 h-5 text-white" />
                </div>
              )}
              <div>
                <h2 className="font-heading font-bold text-lg leading-tight">{TITLES[panel]}</h2>
                <p className="text-white/60 text-xs">{SUBS[panel]}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors flex-shrink-0">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ======== MAIN PANEL ======== */}
        {panel === "main" && (
          <>
            {/* Prominent URL section */}
            <div className="px-6 py-5 border-b border-zinc-100 bg-gradient-to-b from-emerald-50/60 to-white">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <Check className="w-3 h-3 text-white" />
                </div>
                <p className="text-xs font-extrabold text-emerald-700 uppercase tracking-widest">Your Unique Invitation URL is Ready!</p>
              </div>

              {/* Large URL display */}
              <div className="p-4 bg-white border-2 border-[#D4AF37]/30 rounded-2xl shadow-sm mb-3">
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Share this link with your guests:</p>
                <p className="text-sm font-mono text-[#722F37] font-bold break-all leading-relaxed select-all">{publicUrl}</p>
              </div>

              {/* 2 action buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleViewCard}
                  className="flex items-center justify-center gap-2 py-3 bg-[#722F37] text-white rounded-xl text-xs font-bold shadow-sm hover:bg-[#5A242B] transition-all"
                >
                  <Eye className="w-4 h-4" />
                  Open My Card
                </button>
                <button
                  onClick={copyLink}
                  className={`flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold border transition-all ${
                    copied
                      ? "bg-emerald-500 text-white border-emerald-500"
                      : "bg-white text-[#722F37] border-[#722F37]/25 hover:border-[#722F37]/50"
                  }`}
                >
                  {copied ? <><Check className="w-4 h-4" />Copied!</> : <><Copy className="w-4 h-4" />Copy URL</>}
                </button>
              </div>
            </div>

            {/* Primary CTA */}
            <div className="px-6 pt-5">
              <button
                onClick={handleCampaign}
                className="w-full py-4 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-2xl text-sm font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2.5"
              >
                <MessageSquare className="w-5 h-5" />
                Open WhatsApp Campaign
                <ExternalLink className="w-4 h-4 opacity-75" />
              </button>
            </div>

            {/* 3 secondary actions */}
            <div className="px-6 pt-3 pb-5 grid grid-cols-3 gap-2.5">
              <button
                onClick={handleViewCard}
                className="flex flex-col items-center gap-2 py-4 bg-zinc-50 hover:bg-[#722F37]/5 border border-zinc-200 hover:border-[#722F37]/30 rounded-2xl text-xs font-bold text-[#722F37] transition-all"
              >
                <Eye className="w-5 h-5" />
                View Card
              </button>
              <button
                onClick={() => setPanel("download")}
                className="flex flex-col items-center gap-2 py-4 bg-zinc-50 hover:bg-[#722F37]/5 border border-zinc-200 hover:border-[#722F37]/30 rounded-2xl text-xs font-bold text-[#722F37] transition-all"
              >
                <Download className="w-5 h-5" />
                Download
              </button>
              <button
                onClick={() => setPanel("share")}
                className="flex flex-col items-center gap-2 py-4 bg-zinc-50 hover:bg-[#722F37]/5 border border-zinc-200 hover:border-[#722F37]/30 rounded-2xl text-xs font-bold text-[#722F37] transition-all"
              >
                <Share2 className="w-5 h-5" />
                Share
              </button>
            </div>

            <div className="px-6 pb-6">
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex items-start gap-2.5 text-xs text-emerald-700 font-medium">
                <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-500" />
                Click Open WhatsApp Campaign to send personalized invitations to all your guests at once.
              </div>
            </div>
          </>
        )}

        {/* ======== DOWNLOAD PANEL ======== */}
        {panel === "download" && (
          <div className="p-6 flex flex-col gap-3">
            {previewDataUrl ? (
              <>
                <button
                  onClick={downloadJPG}
                  className="w-full flex items-center gap-4 p-4 bg-[#722F37]/5 border border-[#722F37]/15 hover:border-[#722F37]/50 rounded-2xl transition-all group"
                >
                  <div className="w-12 h-12 bg-[#722F37] text-white rounded-xl flex items-center justify-center font-black text-sm flex-shrink-0">JPG</div>
                  <div className="text-left flex-1">
                    <p className="font-bold text-sm text-[#722F37]">Download as JPEG</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">Best for WhatsApp sharing, smaller file size</p>
                  </div>
                  <Download className="w-4 h-4 text-[#722F37] opacity-50 group-hover:opacity-100 flex-shrink-0" />
                </button>

                <button
                  onClick={downloadPNG}
                  disabled={downloading}
                  className="w-full flex items-center gap-4 p-4 bg-[#D4AF37]/5 border border-[#D4AF37]/20 hover:border-[#D4AF37]/60 rounded-2xl transition-all group disabled:opacity-60"
                >
                  <div className="w-12 h-12 bg-[#D4AF37] text-white rounded-xl flex items-center justify-center font-black text-sm flex-shrink-0">
                    {downloading ? <Loader2 className="w-5 h-5 animate-spin" /> : "PNG"}
                  </div>
                  <div className="text-left flex-1">
                    <p className="font-bold text-sm text-[#2C2C2C]">Download as PNG</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">Best print quality, transparent background</p>
                  </div>
                  <Download className="w-4 h-4 text-zinc-400 group-hover:text-zinc-700 flex-shrink-0" />
                </button>

                <button
                  onClick={handleViewCard}
                  className="w-full flex items-center gap-4 p-4 bg-zinc-50 border border-zinc-200 hover:border-zinc-300 rounded-2xl transition-all"
                >
                  <div className="w-12 h-12 bg-zinc-200 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Eye className="w-5 h-5 text-zinc-600" />
                  </div>
                  <div className="text-left flex-1">
                    <p className="font-bold text-sm text-zinc-700">Open in Browser</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">Right-click or long-press to save image</p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                </button>
              </>
            ) : (
              <div className="text-center py-10 text-zinc-400">
                <Download className="w-10 h-10 mx-auto mb-3 opacity-25" />
                <p className="font-semibold text-sm">No preview available</p>
                <p className="text-xs mt-1">Re-save the invitation to generate a downloadable preview</p>
              </div>
            )}
          </div>
        )}

        {/* ======== SHARE PANEL ======== */}
        {panel === "share" && (
          <div className="p-6">
            {typeof navigator !== "undefined" && "share" in navigator && (
              <button
                onClick={() => (navigator as Navigator & { share: (d: object) => Promise<void> }).share({ title: "Wedding Invitation", url: publicUrl }).catch(() => {})}
                className="w-full mb-4 py-3.5 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all"
              >
                <Share2 className="w-4 h-4" /> Share via Device Apps
              </button>
            )}

            <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-3">Share directly to:</p>
            <div className="grid grid-cols-2 gap-2.5">
              {SHARE_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  onClick={opt.action}
                  className={`flex items-center gap-2.5 p-3.5 ${opt.color} border rounded-xl text-sm font-bold transition-all hover:shadow-sm hover:-translate-y-0.5 active:translate-y-0`}
                >
                  {opt.icon}
                  <span className="truncate">{opt.label}</span>
                </button>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-2 p-3 bg-zinc-50 border border-zinc-200 rounded-xl">
              <ExternalLink className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
              <span className="text-[11px] font-mono text-zinc-500 flex-1 truncate">{publicUrl}</span>
              <button onClick={copyLink} className="text-[11px] font-bold text-[#722F37] hover:text-[#5A242B] flex-shrink-0">
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        )}

        <style>{`
          @keyframes slideUp {
            from { opacity: 0; transform: translateY(24px) scale(0.97); }
            to   { opacity: 1; transform: translateY(0)    scale(1); }
          }
        `}</style>
      </div>
    </div>
  );
}
