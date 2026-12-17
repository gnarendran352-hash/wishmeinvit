"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import * as fabric from "fabric";
import {
  MapPin, Calendar, Navigation2, Download, Heart, Clock,
  Share2, Copy, Check, AlertCircle, Loader2, MessageSquare, Info, ExternalLink,
} from "lucide-react";

import { getInvitationFromFirebase } from "@/lib/firestore";
import type { FirestoreInvitation } from "@/lib/firestore";
import { getTemplateById } from "@/lib/templates";
import type { Timestamp } from "firebase/firestore";
import { trackEvent } from "@/lib/adminFirestore";
import {
  applyFabricWatermark, removeFabricWatermark,
  applyCanvas2DWatermark, buildWatermarkCSSBackground,
} from "@/utils/watermark";

export default function PublicCardPage() {
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);

  /* Read invitation ID directly from URL — bypasses Next.js hydration bug
     where useParams() returns the pre-rendered segment ("demo") instead of
     the real segment when served via Firebase rewrite rules. */
  const [invitationId, setInvitationId] = useState<string>("");

  const [invitation,  setInvitation]  = useState<FirestoreInvitation | null>(null);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string | null>(null);
  const [copied,      setCopied]      = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [currentUrl,  setCurrentUrl]  = useState("");
  const [isDemo,      setIsDemo]      = useState(false);

  const canvasElRef = useRef<HTMLCanvasElement>(null);
  const fabricRef   = useRef<fabric.Canvas | null>(null);
  const wrapperRef  = useRef<HTMLDivElement>(null);

  /* ── Read real invitation ID from URL on mount ── */
  useEffect(() => {
    if (typeof window === "undefined") return;
    setCurrentUrl(window.location.href);
    const parts = window.location.pathname.split("/").filter(Boolean);
    /* URL is /card/{id} so parts = ["card", "{id}"] */
    const id = parts[parts.length - 1] || "demo";
    setInvitationId(id);
  }, []);

  /* ── fetch invitation OR load demo template ── */
  useEffect(() => {
    if (!invitationId) { setLoading(false); return; }

    if (invitationId === "demo") {
      /* Load the first template as a demo preview */
      const tpl = getTemplateById("wedding-elegant-cream");
      if (tpl) {
        const demoInv: FirestoreInvitation = {
          templateId:    tpl.id,
          canvasJson:    JSON.stringify(tpl.canvasJSON),
          canvasWidth:   tpl.canvasWidth,
          canvasHeight:  tpl.canvasHeight,
          previewData:   "",
          metadata: {
            brideName:    "",
            groomName:    "",
            weddingDate:  new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
            venue:        "The Grand Palace",
            venueAddress: "123 Wedding Lane, Chennai, Tamil Nadu",
            mapsUrl:      "",
          },
          invitationUrl: "",
          createdAt:     null as unknown as Timestamp,
          updatedAt:     null as unknown as Timestamp,
        };
        setInvitation(demoInv);
        setIsDemo(true);
      }
      setLoading(false);
      return;
    }

    getInvitationFromFirebase(invitationId)
      .then((inv) => {
        if (inv) {
          setInvitation(inv);
          // Track card_view analytics event (fire-and-forget)
          trackEvent("card_view", {
            invitationId,
            templateId: inv.templateId,
          });
        } else {
          setError("Invitation not found. The link may be incorrect or expired.");
        }
      })
      .catch(() => setError("Failed to load invitation. Please check your connection."))
      .finally(() => setLoading(false));
  }, [invitationId]);

  /* ── render Fabric.js canvas once invitation loads ── */
  useEffect(() => {
    if (!invitation?.canvasJson || !canvasElRef.current || canvasReady) return;

    /* The canvas was saved at these dimensions — use actual Firestore values, not hardcoded */
    let savedW = invitation.canvasWidth  || 1500;
    let savedH = invitation.canvasHeight || 2100;

    // ── COMPAT: If saved dimensions are clearly sub-standard (old PPTX parser bug
    // stored native slide px like 396×559 instead of 1500×2100), force correct dims.
    if (savedW < 800 || savedH < 900) {
      console.log(`📐 Sub-standard canvas detected (${savedW}×${savedH}), normalizing to 1500×2100.`);
      savedW = 1500;
      savedH = 2100;
    }

    // ── AUTHORITATIVE CANVAS SIZE: Read from the canvasJson itself ──
    // The upload pipeline (ZIP + PPTX) always stores width/height in the JSON.
    // This overrides any stale Firestore canvasWidth/canvasHeight from old uploads.
    try {
      const parsedForSize = JSON.parse(invitation.canvasJson) as Record<string, unknown>;
      const jsonW = parsedForSize.width  as number | undefined;
      const jsonH = parsedForSize.height as number | undefined;
      if (jsonW && jsonW > 800 && jsonH && jsonH > 900) {
        savedW = jsonW;
        savedH = jsonH;
      }
    } catch { /* use savedW/savedH as-is */ }

    // ── COMPAT: Fix invitations from the erroneously-shifted PPTX template ──
    // A parser bug (June 2026) shifted all objects down by +374px and set
    // canvasHeight=2474. Detect and correct these invitations automatically.
    const isShiftedTemplate = savedW === 1500 && savedH === 2474;
    if (isShiftedTemplate) {
      savedH = 2100; // restore correct canvas height
    }

    /* Scale to fit screen — max 430px wide (matches outer render calc) */
    const maxW     = Math.min(430, (typeof window !== "undefined" ? window.innerWidth : 430) - 24);
    const scale    = maxW / savedW;
    const displayW = Math.round(savedW * scale);
    const displayH = Math.round(savedH * scale);

    /* Expose to outer render via data attribute so dimensions stay in sync */
    if (wrapperRef.current) {
      wrapperRef.current.style.width  = displayW + "px";
      wrapperRef.current.style.height = displayH + "px";
      wrapperRef.current.setAttribute("data-dw", String(displayW));
      wrapperRef.current.setAttribute("data-dh", String(displayH));
    }

    /* Create Fabric canvas at ORIGINAL save dimensions */
    const canvas = new fabric.Canvas(canvasElRef.current, {
      width:         savedW,
      height:        savedH,
      selection:     false,
      interactive:   false,
      renderOnAddRemove: false,
    });
    fabricRef.current = canvas;

    // Microsoft / system fonts that are NOT on Google Fonts — skip loading these
    const NON_GOOGLE_FONTS = new Set([
      "Calibri", "Cambria", "Arial", "Arial Bold", "Arial Narrow",
      "Times New Roman", "Helvetica", "Verdana", "Georgia", "Tahoma",
      "Trebuchet MS", "Century Gothic", "Gill Sans", "Palatino",
      "Franklin Gothic", "Garamond", "Comic Sans MS", "Impact",
    ]);

    // ── Parse JSON ──
    let parsed: Record<string, unknown>;
    try { parsed = JSON.parse(invitation.canvasJson) as Record<string, unknown>; }
    catch { setCanvasReady(true); return; }

    // ── COMPAT: Reverse the +374 position shift on erroneously-shifted invitations ──
    if (isShiftedTemplate && Array.isArray(parsed.objects)) {
      const SHIFT = 374;
      parsed.objects = (parsed.objects as Record<string, unknown>[]).map((obj, idx) => {
        // Index 0 is the background image — always rendered at (0,0) by cover-fill logic below
        if (idx === 0) return obj;
        const curTop = typeof obj.top === "number" ? obj.top : 0;
        return { ...obj, top: curTop - SHIFT };
      });
    }

    // ── Step 1: Normalize type strings to lowercase + strip empty images ──
    if (Array.isArray(parsed.objects)) {
      parsed.objects = (parsed.objects as Record<string, unknown>[])
        .map((obj) => ({
          ...obj,
          type: typeof obj.type === "string" ? (obj.type as string).toLowerCase() : obj.type,
        } as Record<string, unknown>))
        .filter((obj) => {
          if ((obj.type as string) === "image") {
            const src = obj.src as string | undefined;
            return typeof src === "string" && src.length > 20;
          }
          return true;
        });
    }

    // ── Preserve background colour from JSON (supports both key names) ──
    const bgFromJson =
      (parsed.background as string) ||
      (parsed.backgroundColor as string) ||
      "";


    // ── Step 2: Pre-cache all images — both from objects[] and backgroundImage ──
    const imageSrcs: string[] = (Array.isArray(parsed.objects)
      ? (parsed.objects as Record<string, unknown>[])
      : []
    )
      .filter((o) => o.type === "image" && typeof o.src === "string" && (o.src as string).length > 20)
      .map((o) => o.src as string);

    // Also preload the backgroundImage src if present
    const bgImgSrc = (parsed.backgroundImage as Record<string, unknown> | undefined)?.src as string | undefined;
    if (bgImgSrc && bgImgSrc.length > 20 && !imageSrcs.includes(bgImgSrc)) {
      imageSrcs.push(bgImgSrc);
    }

    // Mark every image object in parsed JSON with crossOrigin=anonymous
    // This prevents "tainted canvas" when rendering Supabase CDN images
    if (Array.isArray(parsed.objects)) {
      parsed.objects = (parsed.objects as Record<string, unknown>[]).map(o =>
        (o.type as string) === "image" ? { ...o, crossOrigin: "anonymous" } : o
      );
    }
    if (parsed.backgroundImage && typeof parsed.backgroundImage === "object") {
      parsed.backgroundImage = { ...(parsed.backgroundImage as Record<string, unknown>), crossOrigin: "anonymous" };
    }

    // Preload with 8s timeout so a broken SVG/image never hangs render
    const preloadImage = (src: string): Promise<void> =>
      new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 8000); // 8s safety timeout
        const img = new Image();
        img.crossOrigin = "anonymous"; // required for Supabase CDN images
        img.onload  = () => { clearTimeout(timer); resolve(); };
        img.onerror = () => { clearTimeout(timer); resolve(); };
        img.src = src;
      });

    // ── Step 3: After preloading, load into Fabric canvas ──
    const doRender = () => {
      canvas.renderAll();
      const inner = canvasElRef.current?.parentElement;
      if (inner) {
        inner.style.transform       = "scale(" + scale + ")";
        inner.style.transformOrigin = "top left";
        inner.style.width           = savedW + "px";
        inner.style.height          = savedH + "px";
      }
      setCanvasReady(true);
    };

    Promise.all(imageSrcs.map(preloadImage))
      .then(() => canvas.loadFromJSON(parsed))
      .then(() => {
        // ── COVER-FILL: Fix bg-image/background objects to fill canvas ──
        // ONLY applies to objects EXPLICITLY named "bg-image" or "background".
        // PPTX template images keep their exact saved position/scale — we must NOT
        // override them because they are positioned precisely by the parser.
        canvas.getObjects().forEach((obj) => {
          const objAny = obj as any;
          const isBgByName = obj.type === "image" &&
            (objAny.name === "bg-image" || objAny.name === "background");

          // Skip all non-background images — respect their saved position
          if (!isBgByName) return;

          const el = objAny._element as HTMLImageElement | null;
          if (el && el.naturalWidth > 0 && el.naturalHeight > 0) {
            const natW = el.naturalWidth;
            const natH = el.naturalHeight;
            objAny.width  = natW;
            objAny.height = natH;

            // Cover mode: uniform scale so image fills canvas without distortion
            const coverScale = Math.max(savedW / natW, savedH / natH);
            const bgLeft = (savedW - natW * coverScale) / 2;
            const bgTop  = (savedH - natH * coverScale) / 2;

            obj.set({
              scaleX:  coverScale,
              scaleY:  coverScale,
              left:    bgLeft,
              top:     bgTop,
              originX: "left",
              originY: "top",
              clipPath: undefined,
            });
          }
          canvas.sendObjectToBack(obj);
        });


        // Apply background from saved canvas JSON, fallback to cream for non-template cards
        (canvas as any).backgroundColor = bgFromJson || "#FBF0E3";

        // Fully lock canvas — read-only public card, no editing allowed
        canvas.getObjects().forEach((obj) => {
          obj.selectable  = false;
          obj.evented     = false;
          obj.hasControls = false;
          obj.hasBorders  = false;
          // Prevent text editing on double-click
          if (obj.type === "textbox" || obj.type === "text") {
            (obj as fabric.Textbox).editable = false;
          }
        });
        // Lock canvas-level interaction
        (canvas as any).selection       = false;
        (canvas as any).defaultCursor   = "default";
        (canvas as any).hoverCursor     = "default";
        canvas.discardActiveObject();

        // Load Google Fonts referenced by text objects
        const fontFamilies = new Set<string>();
        canvas.getObjects().forEach((obj) => {
          if (obj.type === "textbox" || obj.type === "text") {
            const ff = (obj as fabric.Textbox).fontFamily;
            if (ff && !NON_GOOGLE_FONTS.has(ff)) fontFamilies.add(ff);
          }
        });

        if (fontFamilies.size > 0) {
          const familyParam = Array.from(fontFamilies)
            .map(f => "family=" + encodeURIComponent(f) + ":ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700")
            .join("&");
          const link = document.createElement("link");
          link.rel  = "stylesheet";
          link.href = "https://fonts.googleapis.com/css2?" + familyParam + "&display=swap";
          link.onload = () => setTimeout(() => canvas.renderAll(), 350);
          document.head.appendChild(link);
        }

        // ── WATERMARK: Apply directly to Fabric canvas (same as download) ──
        // This bakes the watermark into the canvas pixels — matching the
        // visual shown in the reference image with large diagonal text grid.
        // The adaptive color picks white on dark templates, dark on light.
        if (invitation?.watermarked) {
          applyFabricWatermark(canvas as any, fabric);
        }

        // Initial render
        doRender();

        // Extra deferred renders to catch any remaining async image decode
        [300, 800, 1800].forEach((ms) => setTimeout(() => canvas.renderAll(), ms));
      })
      .catch(() => {
        // If anything fails, still show the canvas in its current state
        if (invitation?.watermarked) {
          applyFabricWatermark(canvas as any, fabric);
        }
        doRender();
      });

    return () => { canvas.dispose(); fabricRef.current = null; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invitation]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(currentUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  /** Download invitation with WISH ME INVITES branding watermark baked in (only if premium + unpaid) */
  const handlePublicDownload = async () => {
    const canvas = fabricRef.current;
    if (canvas) {
      try {
        let wmObjs: any[] = [];
        // Apply adaptive watermark only if the invitation requires it
        if (invitation?.watermarked) {
          wmObjs = applyFabricWatermark(canvas as any, fabric);
          canvas.renderAll();
        }
        // Export image
        const dataUrl = (canvas as any).toDataURL({ format: "jpeg", quality: 0.92, multiplier: 1 });
        // Remove watermark from canvas (keep it interactive)
        if (wmObjs.length > 0) {
          removeFabricWatermark(canvas as any, wmObjs);
          canvas.renderAll();
        }
        // Trigger download
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = "wishmeinvites-invitation.jpg";
        a.click();
        return;
      } catch { /* fall through to previewSrc download */ }
    }
    // Fallback: draw watermark on a 2D canvas over previewSrc
    if (previewSrc) {
      const img = new Image();
      img.onload = () => {
        const cv = document.createElement("canvas");
        cv.width = img.width; cv.height = img.height;
        const ctx = cv.getContext("2d")!;
        ctx.drawImage(img, 0, 0);
        // Draw tiled watermark grid only if the invitation requires it
        if (invitation?.watermarked) {
          applyCanvas2DWatermark(ctx, cv.width, cv.height);
        }
        const a = document.createElement("a");
        a.href = cv.toDataURL("image/jpeg", 0.92);
        a.download = "wishmeinvites-invitation.jpg";
        a.click();
      };
      img.src = previewSrc;
    }
  };

  /* ── Loading ── */
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#FFF0F3] to-[#FFFDF0] flex items-center justify-center">
        <div className="text-center px-4">
          <div className="w-16 h-16 border-4 border-[#722F37]/15 border-t-[#722F37] rounded-full animate-spin mx-auto mb-5" />
          <p className="font-heading text-[#722F37] text-xl font-bold">Opening Invitation...</p>
          <p className="text-sm text-zinc-400 mt-1.5 font-medium">Preparing your special moment</p>
        </div>
      </div>
    );
  }

  /* ── Error ── */
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#FFF0F3] to-[#FFFDF0] flex items-center justify-center px-4">
        <div className="max-w-sm w-full text-center">
          <div className="w-16 h-16 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-5 border border-rose-100">
            <AlertCircle className="w-8 h-8 text-rose-500" />
          </div>
          <h2 className="font-heading text-2xl font-bold text-[#722F37] mb-2">Invitation Not Found</h2>
          <p className="text-sm text-zinc-500 mb-8 leading-relaxed font-medium">{error}</p>
          <Link href="/templates"
            className="inline-flex items-center gap-2 px-7 py-3.5 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-full font-bold text-sm shadow-lg hover:shadow-xl transition-all">
            <Heart className="w-4 h-4 fill-current" />
            Create Your Own Invitation
          </Link>
        </div>
      </div>
    );
  }

  /* ── Derived values ── */
  const meta         = invitation?.metadata;

  // ── Extract text from canvas JSON for templates without named smart fields ──
  // PPTX-imported templates name objects text_1, text_2 etc. — not brideName/groomName.
  // Fall back to reading text directly from the canvas JSON objects.
  const canvasObjs: Record<string, unknown>[] = (() => {
    try {
      const p = JSON.parse(invitation?.canvasJson || "");
      return Array.isArray(p.objects) ? p.objects as Record<string, unknown>[] : [];
    } catch { return []; }
  })();
  const getNamedText = (names: string[]) =>
    canvasObjs.find(o => o.type === "textbox" && names.includes((o as any).name ?? ""))
      ? (canvasObjs.find(o => o.type === "textbox" && names.includes((o as any).name ?? "")) as any).text as string
      : undefined;

  const brideName    = meta?.brideName    || getNamedText(["brideName","bride_name","bride"]) || "";
  const groomName    = meta?.groomName    || getNamedText(["groomName","groom_name","groom"]) || "";
  const venueName    = meta?.venue        || getNamedText(["venueName","venue_name","venue"]) || "";
  const venueAddress = meta?.venueAddress || getNamedText(["venueAddress","venue_address"])   || "";
  const mapsUrl      = meta?.mapsUrl      || "";
  const previewSrc   = invitation?.previewData || "";

  const savedW = invitation?.canvasWidth  || 1500;
  // Use actual saved height from Firestore (e.g. 2116 for purple template, not hardcoded 2100)
  const savedH = invitation?.canvasHeight || 2116;
  // Use SAME formula as useEffect so wrapper dimensions always match canvas
  const maxW   = isMounted ? Math.min(430, window.innerWidth - 24) : 430;
  const displayScale = maxW / savedW;
  const displayW     = Math.round(savedW * displayScale);
  const displayH     = Math.round(savedH * displayScale);


  // Build date display: prefer metadata ISO date, fallback to canvas date parts (PPTX templates)
  const dateObj = meta?.weddingDate ? new Date(meta.weddingDate) : null;
  const dateIsDefault = !meta?.weddingDate || meta.weddingDate === "2025-12-25";

  // For PPTX templates: read individual date component objects from canvas
  const canvasMonth   = getNamedText(["month"])   ?? "";
  const canvasDate    = getNamedText(["date"])     ?? "";
  const canvasYear    = getNamedText(["year"])     ?? "";
  const canvasWeekday = getNamedText(["weekday"])  ?? "";
  const canvasTime    = getNamedText(["time"])     ?? "";
  const hasPptxDate   = !!(canvasMonth || canvasDate || canvasYear);

  const formattedDate = hasPptxDate && dateIsDefault
    ? [canvasWeekday, canvasDate ? `${canvasMonth} ${canvasDate}` : canvasMonth, canvasYear].filter(Boolean).join(", ")
    : (dateObj && !isNaN(dateObj.getTime())
        ? dateObj.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })
        : "");
  const formattedDateShort = hasPptxDate && dateIsDefault
    ? [canvasMonth, canvasDate, canvasYear].filter(Boolean).join(" ")
    : (dateObj && !isNaN(dateObj.getTime())
        ? dateObj.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
        : "");
  const formattedTime = canvasTime || "";

  const daysUntil = dateObj && !isNaN(dateObj.getTime()) && !dateIsDefault
    ? Math.max(0, Math.ceil((dateObj.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFF5F7] via-[#FFFDF0] to-[#FFF5F0] text-[#2C2C2C] py-8 px-4 md:py-14 selection:bg-[#B76E79]/20">

      {/* Background blobs */}
      <div className="fixed top-0 left-0 w-72 h-72 bg-gradient-to-br from-[#D4AF37]/8 to-transparent rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
      <div className="fixed bottom-0 right-0 w-96 h-96 bg-gradient-to-tl from-[#B76E79]/8 to-transparent rounded-full blur-3xl translate-x-1/3 translate-y-1/3 pointer-events-none" />

      <div className="max-w-md mx-auto relative z-10">

        {/* Branding */}
        <div className="text-center mb-6">
          <Link href="/" className="inline-flex items-center gap-2 hover:opacity-75 transition-opacity">
            <img src="/logo.png" alt="Wish Me Invites" className="h-14 w-auto object-contain" />
          </Link>
          <p className="text-xs text-zinc-400 font-bold mt-1 uppercase tracking-widest">Digital Wedding Invitation</p>
        </div>


        {/* Demo notice */}
        {isDemo && (
          <div className="mb-5 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-amber-800">This is a Sample Invitation</p>
              <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
                Your personal invitation gets a unique URL after you save it in the editor — e.g.{" "}
                <code className="bg-amber-100 px-1 rounded text-[11px]">/card/abc123</code>
              </p>
              <Link href="/templates"
                className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#722F37] bg-white border border-[#722F37]/20 px-3 py-1.5 rounded-lg hover:bg-[#722F37]/5 transition-all">
                <Heart className="w-3 h-3 fill-current" />
                Create Your Own Free Invitation
              </Link>
            </div>
          </div>
        )}

        {/* Main Card */}
        <div className="bg-white rounded-[28px] shadow-2xl shadow-[#722F37]/10 border border-[#D4AF37]/15 overflow-hidden">
          {/* ── Invitation Canvas Visual ── */}
          <div className="relative border-b border-[#D4AF37]/10 flex items-center justify-center bg-[#FFFEF5]"
            style={{ minHeight: displayH + "px" }}>

          {invitation?.canvasJson && (
            <div
              ref={wrapperRef}
              className="relative overflow-hidden mx-auto"
              style={{ width: displayW + "px", height: displayH + "px" }}
            >
              {/* Fabric.js canvas — doRender() applies CSS scale to canvas-container */}
              <canvas ref={canvasElRef} />

              {/* Watermark is now baked into the Fabric canvas via applyFabricWatermark()
                  — called in doRender(). This matches the download watermark exactly:
                  same font size, diagonal grid, adaptive white/dark color.
                  No CSS overlay needed. */}



            </div>
          )}

            {/* Loading spinner while canvas renders */}
            {!canvasReady && invitation?.canvasJson && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#FFFEF5]">
                <div className="text-center">
                  <Loader2 className="w-10 h-10 text-[#722F37] animate-spin mx-auto mb-2" />
                  <p className="text-xs text-zinc-400 font-medium">Loading invitation...</p>
                </div>
              </div>
            )}

            {/* Fallback: high-quality preview image if no canvasJson */}
            {!invitation?.canvasJson && previewSrc && (
              <div className="w-full" style={{ aspectRatio: "9/16", maxHeight: "560px" }}>
                <img
                  src={previewSrc}
                  alt={"Wedding invitation for " + brideName + " and " + groomName}
                  className="w-full h-full object-contain"
                />
              </div>
            )}

            {/* Text fallback when nothing else available */}
            {!invitation?.canvasJson && !previewSrc && (
              <div className="aspect-[9/16] max-h-[520px] w-full flex flex-col justify-between p-10 relative overflow-hidden bg-[#FFFEF8]">
                <div className="absolute top-5 left-5  border-t-2 border-l-2 border-[#D4AF37]/45 w-8 h-8 rounded-tl" />
                <div className="absolute top-5 right-5 border-t-2 border-r-2 border-[#D4AF37]/45 w-8 h-8 rounded-tr" />
                <div className="absolute bottom-5 left-5  border-b-2 border-l-2 border-[#D4AF37]/45 w-8 h-8 rounded-bl" />
                <div className="absolute bottom-5 right-5 border-b-2 border-r-2 border-[#D4AF37]/45 w-8 h-8 rounded-br" />
                <div className="absolute inset-6 border border-[#D4AF37]/15 rounded-2xl pointer-events-none" />
                <div className="text-center mt-4 z-10">
                  <span className="text-[10px] tracking-[0.3em] uppercase text-[#2C2C2C]/40 font-bold">Wedding Invitation</span>
                  <div className="w-16 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto mt-3 opacity-60" />
                </div>
                <div className="text-center my-auto z-10 flex flex-col items-center gap-2 py-4">
                  <p className="text-[11px] tracking-[0.25em] uppercase text-[#2C2C2C]/45 font-semibold">Together with their families</p>
                  <h1 className="font-script text-5xl text-[#722F37] leading-none mt-4">{brideName}</h1>
                  <div className="flex items-center gap-4 my-2">
                    <div className="h-px w-14 bg-gradient-to-r from-transparent to-[#D4AF37]/60" />
                    <Heart className="w-4 h-4 text-[#B76E79] fill-current" />
                    <div className="h-px w-14 bg-gradient-to-l from-transparent to-[#D4AF37]/60" />
                  </div>
                  <h1 className="font-script text-5xl text-[#722F37] leading-none">{groomName}</h1>
                  <p className="text-[11px] tracking-[0.2em] uppercase text-[#2C2C2C]/45 font-semibold mt-4">Request the honor of your presence</p>
                </div>
                <div className="text-center mb-4 z-10">
                  <div className="w-14 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mx-auto mb-4 opacity-60" />
                  <p className="font-heading text-sm font-bold text-[#D4AF37] uppercase tracking-wider">{formattedDateShort}</p>
                  <p className="text-[10px] text-[#2C2C2C]/45 font-bold uppercase tracking-widest mt-2">{venueName}</p>
                </div>
              </div>
            )}
          </div>

          {/* ── Details ── */}
          <div className="px-8 pt-7 pb-4 text-center border-b border-[#D4AF37]/10">
            <p className="text-xs text-[#B76E79] font-bold uppercase tracking-[0.25em] mb-2">You&apos;re Cordially Invited</p>
            <h2 className="font-heading text-2xl md:text-3xl font-bold text-[#722F37]">
              {brideName} <span className="font-script text-3xl md:text-4xl text-[#D4AF37] mx-1">&</span> {groomName}
            </h2>
          </div>

          <div className="px-7 py-6 flex flex-col gap-4">
            {/* Countdown */}
            {daysUntil !== null && daysUntil > 0 && (
              <div className="bg-gradient-to-r from-[#722F37]/6 to-[#D4AF37]/6 rounded-2xl p-4 flex items-center justify-center gap-3 border border-[#D4AF37]/15">
                <Clock className="w-5 h-5 text-[#D4AF37]" />
                <div>
                  <span className="font-heading text-3xl font-bold text-[#722F37]">{daysUntil}</span>
                  <span className="text-sm text-zinc-500 font-semibold ml-2">days to go</span>
                </div>
              </div>
            )}

            {/* Date & Venue */}
            <div className="flex flex-col gap-3.5 bg-[#FFFDF0] rounded-2xl p-5 border border-[#D4AF37]/12">
              <div className="flex gap-4 items-start">
                <div className="w-10 h-10 bg-[#722F37]/6 rounded-xl flex items-center justify-center text-[#722F37] flex-shrink-0 border border-[#722F37]/10">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-0.5">Date &amp; Time</p>
                  <p className="text-sm font-bold text-[#2C2C2C]">{formattedDate}</p>
                </div>
              </div>

              {venueName && (
                <div className="flex gap-4 items-start pt-3 border-t border-[#D4AF37]/10">
                  <div className="w-10 h-10 bg-[#722F37]/6 rounded-xl flex items-center justify-center text-[#722F37] flex-shrink-0 border border-[#722F37]/10">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-0.5">Venue</p>
                    <p className="text-sm font-bold text-[#2C2C2C]">{venueName}</p>
                    {venueAddress && <p className="text-xs text-zinc-500 mt-1 leading-relaxed font-medium">{venueAddress}</p>}
                  </div>
                </div>
              )}
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col gap-2.5 mt-1">
              {mapsUrl && (
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer"
                  className="w-full text-center py-4 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-2xl text-sm font-bold shadow-lg shadow-[#722F37]/20 hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2">
                  <Navigation2 className="w-4 h-4 fill-current" />
                  Get Directions on Google Maps
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}

              {(previewSrc || invitation?.canvasJson) && (
                <button
                  onClick={handlePublicDownload}
                  className="w-full text-center py-3.5 border-2 border-[#722F37]/15 hover:border-[#722F37]/40 bg-white text-[#722F37] rounded-2xl text-sm font-bold transition-all flex items-center justify-center gap-2 hover:bg-[#722F37]/5"
                >
                  <Download className="w-4 h-4" />
                  Save Invitation Card
                </button>
              )}

              <button onClick={handleCopyLink}
                className="w-full text-center py-3.5 border border-zinc-200 hover:border-zinc-300 bg-zinc-50 text-zinc-600 rounded-2xl text-sm font-bold transition-all flex items-center justify-center gap-2">
                {copied
                  ? <><Check className="w-4 h-4 text-emerald-600" /><span className="text-emerald-600">Link Copied!</span></>
                  : <><Copy className="w-4 h-4" />Copy Invitation Link</>}
              </button>

              <a href={"https://wa.me/?text=" + encodeURIComponent("You are invited! View our wedding invitation: " + currentUrl)}
                target="_blank" rel="noopener noreferrer"
                className="w-full text-center py-3.5 bg-[#25D366] hover:bg-[#1da851] text-white rounded-2xl text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-sm">
                <MessageSquare className="w-4 h-4" />
                Share via WhatsApp
              </a>
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="mt-10 text-center pb-8">
          <p className="text-xs text-zinc-400 font-semibold mb-2">Want to create your own digital wedding invitation?</p>
          <Link href="/templates"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#722F37] hover:text-[#B76E79] transition-colors">
            <Share2 className="w-3.5 h-3.5" />
            Create Free with Wish me Invites
          </Link>

        </div>

      </div>
    </div>
  );
}
