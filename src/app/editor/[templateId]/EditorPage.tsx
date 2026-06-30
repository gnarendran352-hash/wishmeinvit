"use client";

import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import {
  Undo, Redo, ZoomIn, ZoomOut, Download, Share2, Trash2, Type,
  Sparkles, QrCode, Settings, HelpCircle, AlignLeft, AlignCenter,
  AlignRight, Bold, Italic, Underline, Info, Image as ImageIcon, Layers,
  ChevronUp, ChevronDown, ChevronLeft, ChevronRight, X, Heart, ArrowLeft, Copy, Check,
  Eye, MessageSquare, AlertCircle, Loader2, ExternalLink,
  AlertTriangle, PaintBucket, FileImage, Palette, GripVertical, MousePointer2,
  Lock, Unlock, FileJson, FilePlus, FlipHorizontal, FlipVertical,
  ChevronsUp, ChevronsDown, Crown, CheckCircle2,
} from "lucide-react";

import * as fabric from "fabric";
import QRCode from "qrcode";
import { getTemplateById } from "@/lib/templates";
import { saveInvitationToFirebase, compressImage } from "@/lib/firestore";
import { auth } from "@/lib/firebase";
import { FRAMES, BORDERS, ELEMENTS, BACKGROUNDS } from "@/lib/assets";
import { GOOGLE_FONTS as FONTS, loadGoogleFont, FONT_CATEGORIES } from "@/lib/fonts";
import type { WeddingTemplate, AssetItem, FabricObjectJSON } from "@/lib/types";
import { loadTemplatePreserved, validateTemplateImport, type ValidationResult } from "@/lib/templatePreserver";
import { injectBrandingLayer } from "@/lib/branding";
import { trackEvent, incrementTemplateUsage } from "@/lib/adminFirestore";
import { parsePdfToImages } from "@/lib/pdfParser";
import {
  calculateSnap, drawGuides, clearGuides, drawSafeArea,
  drawDistances, snapAngle, getObjectBounds,
} from "@/lib/canvasGuides";

type SidebarTab = "text" | "assets" | "qrcode" | "config" | "upload" | "background";

import { ShareCenter } from "@/components/ShareCenter";
import PremiumModal    from "@/components/PremiumModal";
import PaymentComingSoonModal from "@/components/PaymentComingSoonModal";
import PremiumBadge    from "@/components/PremiumBadge";
import { usePremium }  from "@/hooks/usePremium";
import { getPaymentSettings, PaymentSettings } from "@/lib/paymentService";
import { exportCanvas } from "@/services/exportService";
import { buildWatermarkCSSBackground, applyBranding } from "@/utils/watermark";

function SaveOverlay({ step, progress }: { step: string; progress: number }) {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-8 text-center border border-[#D4AF37]/20">
        <div className="w-16 h-16 bg-[#722F37]/8 rounded-full flex items-center justify-center mx-auto mb-5 border border-[#722F37]/10">
          <Loader2 className="w-8 h-8 text-[#722F37] animate-spin" />
        </div>
        <h3 className="font-heading font-bold text-xl text-[#722F37] mb-2">Saving Invitation...</h3>
        <p className="text-sm text-zinc-500 mb-6 font-medium min-h-[20px]">{step}</p>
        <div className="w-full bg-zinc-100 rounded-full h-3 overflow-hidden">
          <div
            className="bg-gradient-to-r from-[#722F37] to-[#B76E79] h-3 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs text-zinc-400 mt-2.5 font-mono font-bold">{progress}%</p>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   DRAGGABLE FLOATING BAR
───────────────────────────────────────────── */
function DraggableBar({ children }: { children: React.ReactNode }) {
  const [pos, setPos] = React.useState<{ x: number; y: number } | null>(null);
  const dragging = React.useRef(false);
  const startOffset = React.useRef({ x: 0, y: 0 });
  const barRef = React.useRef<HTMLDivElement>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    if (!barRef.current) return;
    e.preventDefault();
    dragging.current = true;
    const rect = barRef.current.getBoundingClientRect();
    startOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    barRef.current.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current || !barRef.current) return;
    const parent = barRef.current.offsetParent as HTMLElement;
    if (!parent) return;
    const pr = parent.getBoundingClientRect();
    const br = barRef.current.getBoundingClientRect();
    let nx = e.clientX - pr.left - startOffset.current.x;
    let ny = e.clientY - pr.top  - startOffset.current.y;
    nx = Math.max(0, Math.min(nx, pr.width  - br.width));
    ny = Math.max(0, Math.min(ny, pr.height - br.height));
    setPos({ x: nx, y: ny });
  };

  const onPointerUp = () => { dragging.current = false; };

  const style: React.CSSProperties = pos
    ? { position: "absolute", left: pos.x, top: pos.y, transform: "none" }
    : { position: "absolute", bottom: "3.5rem", left: "50%", transform: "translateX(-50%)" };

  return (
    <div
      ref={barRef}
      style={style}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      className="bg-white/95 backdrop-blur-md border border-[#D4AF37]/25 rounded-full flex items-center shadow-xl z-20 animate-slide-in select-none"
    >
      {/* Drag grip */}
      <div
        onPointerDown={onPointerDown}
        className="pl-2 pr-1 py-2.5 cursor-grab active:cursor-grabbing text-zinc-300 hover:text-zinc-400 transition-colors flex-shrink-0"
        title="Drag to move"
      >
        <GripVertical className="w-4 h-4" />
      </div>
      <div className="flex items-center gap-2.5 pr-3 py-2.5">
        {children}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   MAIN EDITOR
───────────────────────────────────────────── */
export default function EditorPage({ adminMode = false }: { adminMode?: boolean }) {
  const params  = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  // Read real templateId from URL — useParams() returns the pre-rendered slug
  // on statically-exported pages when served via Firebase rewrite rules.
  // IMPORTANT: For /admin/template-editor?id=UUID, we MUST also check
  // window.location.search directly because useSearchParams() may not be
  // populated during the initial render in Next.js static export mode.
  const [templateId, setTemplateId] = useState<string>(() => {
    // Server-side: use params/searchParams
    const fromParams = (params?.templateId as string) || (searchParams?.get("id") as string) || "";
    return fromParams;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    // Primary: read from actual URL (always reliable in browser)
    const parts = window.location.pathname.split("/").filter(Boolean);
    const urlId = parts.length >= 2 && parts[0] === "editor" ? parts[1] : null;
    const urlSearch = new URLSearchParams(window.location.search);
    const fromUrl = urlId || urlSearch.get("id") || (params?.templateId as string) || (searchParams?.get("id") as string) || "";
    if (fromUrl) setTemplateId(fromUrl);
  }, [params?.templateId, searchParams]);

  const [template, setTemplate] = useState<WeddingTemplate | null>(null);
  const [activeTab, setActiveTab]         = useState<SidebarTab>("text");
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [mobileActiveTab, setMobileActiveTab] = useState<SidebarTab>("text");

  // Canvas
  const canvasRef           = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef     = useRef<fabric.Canvas | null>(null);
  const containerRef        = useRef<HTMLDivElement>(null);
  const [selectedObject, setSelectedObject]         = useState<fabric.FabricObject | null>(null);
  const [selectedObjectType, setSelectedObjectType] = useState<string | null>(null);

  // History
  const historyStack    = useRef<string[]>([]);
  const redoStack       = useRef<string[]>([]);
  const isLoadingHistory = useRef(false);

  // Zoom
  const [zoom, setZoom]       = useState(100);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [isDownloading,    setIsDownloading]    = useState(false);
  const [bgColor,          setBgColor]          = useState("#FFFEF5");

  // ── Canva-style guide system ──
  const guideCanvasRef   = useRef<HTMLCanvasElement | null>(null);
  const guideRafRef      = useRef<number | null>(null);
  const pendingGuides    = useRef<import("@/lib/canvasGuides").Guide[]>([]);
  const [showSafeArea,   setShowSafeArea]   = useState(false);
  const [dimTooltip,     setDimTooltip]     = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [posTooltip,     setPosTooltip]     = useState<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const [rotTooltip,     setRotTooltip]     = useState<{ x: number; y: number; angle: number } | null>(null);

  // Copy-paste clipboard (stored as cloned Fabric object)
  const clipboardRef = useRef<fabric.FabricObject | null>(null);
  // canvasDimensions = display (CSS) size for outer layout wrapper
  const [canvasDimensions, setCanvasDimensions] = useState({ width: 432, height: 768 });
  // editorScale = CSS scale factor: nativeW × editorScale = displayW
  const [editorScale, setEditorScale] = useState(0.4);
  // nativeW/H = Fabric canvas internal resolution (full quality)
  const [nativeW, setNativeW] = useState(1500);
  const [nativeH, setNativeH] = useState(2100);
  const [mobileTab,        setMobileTab]        = useState<SidebarTab | null>(null);
  const [leftCollapsed,    setLeftCollapsed]    = useState(false);
  const [rightCollapsed,   setRightCollapsed]   = useState(false);
  const [sidebarOpen,      setSidebarOpen]      = useState(false);

  // Metadata
  const [brideName,    setBrideName]    = useState("Sarah Elizabeth");
  const [groomName,    setGroomName]    = useState("James Michael");
  const [weddingDate,  setWeddingDate]  = useState("2025-12-25");
  const [weddingTime,  setWeddingTime]  = useState("At Four O'Clock in the Evening");
  const [venue,        setVenue]        = useState("The Grand Ballroom");
  const [venueAddress, setVenueAddress] = useState("123 Wedding Avenue, New York, NY 10001");
  const [mapsUrl,      setMapsUrl]      = useState("https://maps.google.com");

  // QR
  const [qrGenerated,  setQrGenerated]  = useState(false);
  const [qrGenerating, setQrGenerating] = useState(false);

  // Detected config fields (names of CONFIG_FIELD_DEFS ids present in current canvas)
  const [detectedConfigFields, setDetectedConfigFields] = useState<Set<string>>(new Set());

  // Assets
  const [assetCategory, setAssetCategory] = useState<"frames"|"borders"|"elements"|"backgrounds">("elements");

  // Admin-uploaded custom elements
  const [customElements,      setCustomElements]      = useState<import("@/lib/adminTypes").FirestoreElement[]>([]);
  const [customElementsLoaded,setCustomElementsLoaded] = useState(false);
  const [customElementsCat,   setCustomElementsCat]   = useState<string>("all");

  // Font search
  const [fontSearch, setFontSearch] = useState("");
  // Visual font picker open state (right panel)
  const [fontPickerOpen, setFontPickerOpen] = useState(false);
  // Resizable panel widths (px)
  const [leftPanelWidth,  setLeftPanelWidth]  = useState(400);
  const [rightPanelWidth, setRightPanelWidth] = useState(360);
  // Force-render counter: sliders are controlled inputs that need a React re-render
  // to actually move their thumb after mutating the Fabric object in-place.
  const [, forceRender] = useState(0);
  const triggerPropRender = () => forceRender(k => k + 1);

  // Lock body scroll while editor is mounted (prevents page-level scrolling)
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
      document.documentElement.style.overflow = "";
    };
  }, []);

  // Image upload feedback
  const [imageWarning, setImageWarning] = useState<string | null>(null);
  const [pdfLoading,   setPdfLoading]   = useState(false);

  // ── Stable refs so Fabric.js callbacks always see latest values ──
  const editorScaleRef   = useRef(editorScale);
  const zoomRef          = useRef(zoom);
  const showSafeAreaRef  = useRef(showSafeArea);
  useEffect(() => { editorScaleRef.current  = editorScale; },  [editorScale]);
  useEffect(() => { zoomRef.current         = zoom; },          [zoom]);
  useEffect(() => {
    showSafeAreaRef.current = showSafeArea;
    // Re-render guide canvas whenever safe-area toggle changes
    if ((window as any).__scheduleGuideRender) (window as any).__scheduleGuideRender();
  }, [showSafeArea]);

  // Save & Share
  const [saveStep,     setSaveStep]     = useState("");
  const [saveProgress, setSaveProgress] = useState(0);
  const [isSaving,     setIsSaving]     = useState(false);
  const [saveError,    setSaveError]    = useState<string | null>(null);
  const [shareCenter, setShareCenter]   = useState<{
    publicUrl: string;
    invitationId: string;
    previewDataUrl: string;
  } | null>(null);

  // Smart Fields — auto-detected named textbox objects in the loaded template
  const [smartFields, setSmartFields] = useState<{ name: string; label: string; value: string; emoji: string }[]>([]);

  // Template loading state — true while async Supabase/Firestore fetch is in progress
  const [templateLoading, setTemplateLoading] = useState(false);

  // Check URL params for force watermark (returned from premium checkout)
  const forceWatermarkParam = searchParams?.get("watermark") === "true";

  // Template validation
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [validationRejected, setValidationRejected] = useState(false);

  // Admin upload dialog
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [uploadName,       setUploadName]       = useState("");
  const [uploadCategory,   setUploadCategory]   = useState("Wedding");
  const [uploadTags,       setUploadTags]       = useState("");
  const [isUploading,      setIsUploading]      = useState(false);
  const [uploadDone,       setUploadDone]       = useState(false);
  const [uploadError,      setUploadError]      = useState<string | null>(null);

  // ── Premium & Payment state ──────────────────────────────────────
  const [isPremiumTemplate,   setIsPremiumTemplate]   = useState(false);
  const [templatePrice,       setTemplatePrice]       = useState(199);
  const [showPaymentModal,    setShowPaymentModal]    = useState(false);
  const [showComingSoonModal, setShowComingSoonModal] = useState(false);
  const [paymentSettings,     setPaymentSettings]     = useState<PaymentSettings | null>(null);
  const [paymentPendingFormat,setPaymentPendingFormat]= useState<"png"|"jpg"|"pdf"|null>(null);
  const [paymentActionType,   setPaymentActionType]   = useState<"download"|"share">("download");

  const { premiumUnlocked, exportMode, setExportMode } = usePremium();

  useEffect(() => {
    getPaymentSettings().then(setPaymentSettings);
  }, []);

  /* ── Load Template — local first, Firestore fallback ── */
  useEffect(() => {
    if (!templateId) return;

    const applyTemplate = (found: WeddingTemplate) => {
      trackEvent("template_view", { templateId });
      // Read premium flags: check both isPremium field AND canvas JSON type field
      // Supports: { isPremium: true } on template doc  OR  { "type": "premium" } in canvasJSON
      let parsedCanvas = found.canvasJSON;
      if (typeof parsedCanvas === "string") {
        try { parsedCanvas = JSON.parse(parsedCanvas); } catch { parsedCanvas = { version: "6.0.0", objects: [], background: "#ffffff" }; }
      }
      
      // IMPORTANT: Update found.canvasJSON to be the parsed object so subsequent code doesn't crash!
      found.canvasJSON = parsedCanvas as any;

      setTemplate(found);

      const canvasType = (parsedCanvas as any)?.type;
      const isPrem  = Boolean((found as any).isPremium) || canvasType === "premium" || (found.tags && found.tags.includes("premium"));
      const price   = (found as any).price     ?? 199;
      setIsPremiumTemplate(isPrem);
      setTemplatePrice(price);
      const findText = (name: string) =>
        found.canvasJSON.objects?.find((o: FabricObjectJSON) => o.name === name)?.text as string | undefined;
      if (findText("brideName"))    setBrideName(findText("brideName")!);
      if (findText("groomName"))    setGroomName(findText("groomName")!);
      if (findText("venueName"))    setVenue(findText("venueName")!);
      if (findText("venueAddress")) setVenueAddress(findText("venueAddress")!);
    };

    // 1. Try local built-in templates first (fast, no network)
    const local = getTemplateById(templateId);
    if (local) { applyTemplate(local); return; }



    // 2. Fetch from Firestore (handles auto-generated IDs AND local overrides like pricing)
    setTemplateLoading(true);
    import("firebase/firestore").then(({ getDoc, doc }) => {
      import("@/lib/firebase").then(({ db }) => {
        getDoc(doc(db, "templates", templateId)).then((snap) => {
          if (!snap.exists()) {
            trackEvent("template_load_failed", { templateId });
            setTemplateLoading(false);
            return;
          }
          const data = snap.data();
          // Build a WeddingTemplate-compatible object from Firestore data
          let parsedCanvas = data.canvasJSON;
          if (typeof parsedCanvas === "string") {
            try { parsedCanvas = JSON.parse(parsedCanvas); } catch { parsedCanvas = { version: "6.0.0", objects: [], background: "#fff" }; }
          }
          const synthetic: WeddingTemplate = {
            id:          snap.id,
            name:        data.name ?? "Custom Template",
            category:    (data.category ?? "wedding") as WeddingTemplate["category"],
            thumbnail:   data.thumbnailBase64 ?? "",
            tags:        data.tags ?? [],
            canvasWidth:  data.canvasWidth ?? 1500,
            canvasHeight: data.canvasHeight ?? 2100,
            canvasJSON:   parsedCanvas,
            createdAt:   "",
            // ── Premium fields — MUST be copied from Firestore ──────────
            isPremium: data.isPremium ?? false,
            price:     data.price     ?? 199,
          } as WeddingTemplate & { isPremium: boolean; price: number };

          applyTemplate(synthetic);
          setTemplateLoading(false);
        }).catch(() => {
          trackEvent("template_load_failed", { templateId });
          setTemplateLoading(false);
        });
      });
    });   // closes import("firebase/firestore")


    // 3. Supabase — UUID-format template IDs (uploaded via ZIP)
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (UUID_RE.test(templateId)) {
      setTemplateLoading(true);
      Promise.all([
        import("@/lib/supabaseTemplates").then(m => m.getSupabaseTemplateById(templateId)),
      ]).then(async ([meta]) => {
        if (!meta) { trackEvent("template_load_failed", { templateId }); return; }
        try {
          const res  = await fetch(meta.template_url);
          let json = await res.json() as Record<string, unknown>;

          const synthetic: WeddingTemplate = {
            id:           meta.id,
            name:         meta.name,
            category:     (meta.category as WeddingTemplate["category"]) ?? "wedding",
            thumbnail:    meta.preview_url ?? "",
            tags:         meta.tags ?? [],
            canvasWidth:  (json.width  as number) ?? 1500,
            canvasHeight: (json.height as number) ?? 2100,
            canvasJSON:   json as unknown as import("@/lib/types").FabricCanvasJSON,
            createdAt:    meta.created_at,
            // ── Premium fields from Supabase meta ───────────────────────
            isPremium: (meta as any).isPremium ?? false,
            price:     (meta as any).price     ?? 199,
          } as WeddingTemplate & { isPremium: boolean; price: number };
          applyTemplate(synthetic);

          setTemplateLoading(false);
          // Auto-detect all named text objects as smart fields
          // Supports both camelCase (brideName) and underscore (bride_name) formats
          const objects = (json.objects ?? []) as FabricObjectJSON[];
          const FIELD_LABELS: Record<string, string> = {
            brideName: "Bride Name",     bride_name: "Bride Name",
            groomName: "Groom Name",     groom_name: "Groom Name",
            venueName: "Venue Name",     venue_name: "Venue Name",
            venueAddress: "Venue Address", venue_address: "Venue Address",
            date: "Date",               weddingDate: "Date",  wedding_date: "Date",
            time: "Time",               weddingTime: "Time",  wedding_time: "Time",
            phone: "Phone",             phoneNumber: "Phone",
            hashtag: "Hashtag",         familyName: "Family Name",
          };
          const EMOJIS: Record<string, string> = {
            brideName: "👰", bride_name: "👰",
            groomName: "🤵", groom_name: "🤵",
            venueName: "📍", venue_name: "📍",
            venueAddress: "🗺️", venue_address: "🗺️",
            date: "📅", weddingDate: "📅", wedding_date: "📅",
            time: "⏰", weddingTime: "⏰", wedding_time: "⏰",
            phone: "📞", phoneNumber: "📞", hashtag: "#", familyName: "👪",
          };
          const detected = objects
            .filter(o => o.type === "textbox" && o.name && FIELD_LABELS[o.name])
            .map(o => ({
              name:  o.name!,
              label: FIELD_LABELS[o.name!] ?? o.name!,
              value: (o.text ?? "") as string,
              emoji: EMOJIS[o.name!] ?? "✏️",
            }));
          if (detected.length) setSmartFields(detected);
        } catch { trackEvent("template_load_failed", { templateId }); setTemplateLoading(false); }
      });
      return;
    }
  }, [templateId]);

  /* ── Auto-open Text panel on mount (Canva UX) ── */
  useEffect(() => {
    const t = setTimeout(() => { setActiveTab("text"); setSidebarOpen(true); }, 600);
    return () => clearTimeout(t);
  }, []);


  /* ── History helpers ── */
  const saveStateToHistory = useCallback(() => {
    if (!fabricCanvasRef.current || isLoadingHistory.current) return;
    // Include custom properties so undo/redo preserves name, editable etc.
    const json = JSON.stringify((fabricCanvasRef.current as any).toJSON(["name", "id", "editable", "backgroundColor"]));
    if (historyStack.current[historyStack.current.length - 1] !== json) {
      historyStack.current.push(json);
      if (historyStack.current.length > 50) historyStack.current.shift();
      redoStack.current = [];
    }
  }, []);

  const triggerUndo = useCallback(() => {
    if (!fabricCanvasRef.current || historyStack.current.length <= 1) return;
    const cur = historyStack.current.pop();
    if (cur) redoStack.current.push(cur);
    const prev = historyStack.current[historyStack.current.length - 1];
    if (prev) {
      isLoadingHistory.current = true;
      try {
        fabricCanvasRef.current.loadFromJSON(JSON.parse(prev)).then(() => {
          fabricCanvasRef.current?.renderAll();
          isLoadingHistory.current = false;
          setSelectedObject(null); setSelectedObjectType(null);
        }).catch((err: unknown) => {
          console.error("Undo failed:", err);
          isLoadingHistory.current = false;
        });
      } catch (err) {
        console.error("Undo parse failed:", err);
        isLoadingHistory.current = false;
      }
    }
  }, []);

  const triggerRedo = useCallback(() => {
    if (!fabricCanvasRef.current || redoStack.current.length === 0) return;
    const next = redoStack.current.pop();
    if (next) {
      historyStack.current.push(next);
      isLoadingHistory.current = true;
      fabricCanvasRef.current.loadFromJSON(JSON.parse(next)).then(() => {
        fabricCanvasRef.current?.renderAll();
        isLoadingHistory.current = false;
        setSelectedObject(null); setSelectedObjectType(null);
      });
    }
  }, []);

  /* ── Initialize Canvas ── */
  useEffect(() => {
    if (!canvasRef.current || !template) return;

    const isMobile = window.innerWidth < 768;
    const headerH    = 48;
    const bottomBarH = isMobile ? 56 : 0;
    const iconBarW   = isMobile ? 0 : 64;
    const lPanelW    = isMobile ? 0 : leftPanelWidth;
    const rPanelW    = isMobile ? 0 : rightPanelWidth;
    const availH = Math.max(400, window.innerHeight - headerH - bottomBarH - 32);
    const availW = Math.max(240, window.innerWidth - iconBarW - lPanelW - rPanelW - 32);

    const loadTemplate = async () => {
      // ── FULL-RESOLUTION RENDERING ──
      // Canvas renders at native template resolution (1500x2100).
      // We CSS-scale the canvas container down to fit the screen.
      // This makes text, images, and backgrounds pixel-sharp — identical to download.
      const srcW: number = (template.canvasJSON as any).width  || 1500;
      const srcH: number = (template.canvasJSON as any).height || 2100;
      const scaleFactor = Math.min(availH / srcH, availW / srcW) * 0.97;
      const displayW = Math.round(srcW * scaleFactor);
      const displayH = Math.round(srcH * scaleFactor);

      // Store for layout (outer wrapper CSS size) and operations
      setCanvasDimensions({ width: displayW, height: displayH });
      setEditorScale(scaleFactor);
      setNativeW(srcW);
      setNativeH(srcH);
      // Initialize background color from template
      const templateBgColor = (template.canvasJSON as any).background
        || (template.canvasJSON as any).backgroundColor || "#FFFEF5";
      setBgColor(templateBgColor);

    const canvas = new fabric.Canvas(canvasRef.current!, {
        width: srcW, height: srcH,   // ← NATIVE resolution: crisp rendering
      backgroundColor: template.canvasJSON.background || "#FFFEF5",
      preserveObjectStacking: true,
      enableRetinaScaling: true,
    });
    fabricCanvasRef.current = canvas;

    // ── CRITICAL: Allow cross-origin images to be exported via toDataURL ──
    // Without this, Supabase CDN images "taint" the canvas and block saving.
    try { (fabric as any).config?.configure({ crossOrigin: "anonymous" }); } catch {}
    try { (fabric as any).Image.prototype.crossOrigin = "anonymous"; } catch {}
    // Fabric.js v6 global default — applies to ALL FabricImage instances from loadFromJSON
    try {
      if ((fabric as any).FabricImage) {
        (fabric as any).FabricImage.ownDefaults = {
          ...(((fabric as any).FabricImage.ownDefaults) ?? {}),
          crossOrigin: "anonymous",
        };
      }
    } catch {}

      // ══════════════════════════════════════════════════════════════════
      //  PIXEL-PERFECT TEMPLATE PRESERVER
      //  Uses a single loadFromJSON call that preserves object order,
      //  then restores exact positions, fixes PNG rendering,
      //  applies locking, and validates the result.
      // ══════════════════════════════════════════════════════════════════

      let importValidation: ValidationResult;
      try {
        const brandedJSON = injectBrandingLayer(template.canvasJSON, template.isPremium, template.showBranding);
        const result = await loadTemplatePreserved(canvas, brandedJSON);
        importValidation = result.validation;
      } catch (err) {
        console.error("Template load failed:", err);
        // Fallback: load objects directly without preservation pipeline
        try {
          const fallbackObjects = ((template.canvasJSON as any).objects ?? []).filter((obj: any) => {
            if (obj.type === "image" && typeof obj.src === "string") {
              if (!obj.src.startsWith("http") && !obj.src.startsWith("data:")) return false;
            }
            return true;
          });
          let fallbackBg = (template.canvasJSON as any).background;
          if (fallbackBg && typeof fallbackBg === "object" && fallbackBg.type === "image" && typeof fallbackBg.src === "string") {
            if (!fallbackBg.src.startsWith("http") && !fallbackBg.src.startsWith("data:")) {
              fallbackBg = "#FFFEF5"; // Strip invalid background image
            }
          }
          
          const fallbackCanvasJSON = {
            version: "6.0.0",
            objects: fallbackObjects,
            background: fallbackBg || "#FFFEF5",
          };
          const brandedFallbackJSON = injectBrandingLayer(fallbackCanvasJSON as any, template.isPremium, template.showBranding);
          await canvas.loadFromJSON(brandedFallbackJSON);
          canvas.renderAll();
          importValidation = { passed: false, checks: [], errors: [`Load error: ${err}`], warnings: [] };
        } catch (fallbackErr) {
          console.error("Fallback load also failed:", fallbackErr);
          importValidation = { passed: false, checks: [], errors: [`Both loads failed: ${err}, ${fallbackErr}`], warnings: [] };
        }
      }

      setValidationResult(importValidation);
      setValidationRejected(!importValidation.passed);

      if (!importValidation.passed) {
        console.warn("Template validation warnings:", importValidation.warnings);
        console.warn("Template validation errors:", importValidation.errors);
      }

      // Pre-load Google Fonts (including italic variants for PPTX templates)
      const loadedFontIds = new Set<string>();
      (template.canvasJSON.objects as FabricObjectJSON[]).forEach((obj) => {
        if (obj.type === "textbox" && obj.fontFamily) {
          const family = obj.fontFamily as string;
          const linkId = `font-preload-${family.replace(/\s+/g, "-")}`;
          if (!loadedFontIds.has(linkId) && !document.getElementById(linkId)) {
            loadedFontIds.add(linkId);
            const encoded = encodeURIComponent(family);
            const link = document.createElement("link");
            link.id = linkId;
            link.rel = "stylesheet";
            link.href = `https://fonts.googleapis.com/css2?family=${encoded}:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&display=swap`;
            document.head.appendChild(link);
          }
        }
      });

      // Re-enforce editability on text objects (overrides locking for text)
      canvas.getObjects().forEach((obj: any) => {
        if (obj.type === "textbox" || obj.type === "text" || obj.type === "i-text") {
          (obj as fabric.Textbox).editable = true;
          obj.selectable = true;
          obj.evented    = true;
        }
      });

      detectSmartFields(canvas);
      detectConfigFields(canvas);

      // NOTE: Watermark for EXPORT is handled by exportService (applyFabricWatermark → toDataURL → removeFabricWatermark).
      // The editor PREVIEW watermark is a pure CSS overlay div (pointer-events:none) below the canvas.
      // We do NOT permanently add Fabric objects to the editable canvas — that causes overlap/doubling.

      canvas.renderAll();
      [300, 800, 1800, 3000].forEach(ms => setTimeout(() => canvas.renderAll(), ms));


    };

    loadTemplate();

    // Event listeners — use fabricCanvasRef since canvas is scoped inside loadTemplate
    const getCanvas = () => fabricCanvasRef.current;

    const onSelectionCreated = () => { const a = getCanvas()?.getActiveObject(); if (a) { setSelectedObject(a); setSelectedObjectType(a.type); } };
    const onSelectionUpdated = () => { const a = getCanvas()?.getActiveObject(); if (a) { setSelectedObject(a); setSelectedObjectType(a.type); } };
    const onSelectionCleared = () => { setSelectedObject(null); setSelectedObjectType(null); };
    const onObjectModified  = () => saveStateToHistory();

    // Attach after a short delay so fabricCanvasRef.current is set by loadTemplate
    const attachListeners = () => {
      const cvs = fabricCanvasRef.current;
      if (!cvs) return;
      cvs.on("selection:created", onSelectionCreated);
      cvs.on("selection:updated", onSelectionUpdated);
      cvs.on("selection:cleared", onSelectionCleared);
      cvs.on("object:modified",   onObjectModified);

      // ── Text editing: pin hidden textarea so browser never scrolls to it ──
      cvs.on("text:editing:entered", (e: any) => {
        const ta = (e?.target as any)?.hiddenTextarea as HTMLTextAreaElement | null;
        if (ta) {
          Object.assign(ta.style, {
            position: "fixed", top: "0px", left: "0px",
            width: "1px", height: "1px", opacity: "0",
            overflow: "hidden", fontSize: "1px",
            border: "none", padding: "0", outline: "none", zIndex: "-1",
          });
        }
        requestAnimationFrame(() => {
          if (containerRef.current) {
            containerRef.current.scrollTop  = 0;
            containerRef.current.scrollLeft = 0;
          }
        });
      });

      // ── Canva-style: DRAG ──
      cvs.on("object:moving", (e: any) => {
        const obj = e.target;
        if (!obj) return;
        const allObjs = cvs.getObjects();
        const nW = (cvs as any).width  as number;
        const nH = (cvs as any).height as number;
        const { deltaX, deltaY, guides } = calculateSnap(obj, allObjs, nW, nH);
        if (deltaX !== 0) obj.set("left", obj.left + deltaX);
        if (deltaY !== 0) obj.set("top",  obj.top  + deltaY);
        if (deltaX !== 0 || deltaY !== 0) obj.setCoords();
        pendingGuides.current = guides;
        // Show position tooltip
        const b = getObjectBounds(obj);
        const sc = editorScaleRef.current * (zoomRef.current / 100);
        setPosTooltip({ x: b.left * sc, y: b.top * sc, ox: Math.round(b.left), oy: Math.round(b.top) });
        setDimTooltip(null); setRotTooltip(null);
        scheduleGuideRender();
      });

      // ── Canva-style: RESIZE ──
      cvs.on("object:scaling", (e: any) => {
        const obj = e.target;
        if (!obj) return;
        pendingGuides.current = [];
        const b  = getObjectBounds(obj);
        const sc = editorScaleRef.current * (zoomRef.current / 100);
        setDimTooltip({ x: b.left * sc, y: b.top * sc, w: Math.round(b.width), h: Math.round(b.height) });
        setPosTooltip(null); setRotTooltip(null);
        scheduleGuideRender();
      });

      // ── Canva-style: ROTATE ──
      cvs.on("object:rotating", (e: any) => {
        const obj = e.target;
        if (!obj) return;
        const snapped = snapAngle(obj.angle ?? 0);
        if (Math.abs(snapped - (obj.angle ?? 0)) < 6) obj.set("angle", snapped);
        const b  = getObjectBounds(obj);
        const sc = editorScaleRef.current * (zoomRef.current / 100);
        setRotTooltip({ x: b.centerX * sc, y: b.top * sc, angle: Math.round(obj.angle ?? 0) });
        setPosTooltip(null); setDimTooltip(null);
      });

      // ── Clear guides + tooltips on mouse-up ──
      cvs.on("mouse:up", () => {
        pendingGuides.current = [];
        scheduleGuideRender();
        setTimeout(() => {
          setPosTooltip(null); setDimTooltip(null); setRotTooltip(null);
        }, 400);
      });
    };

    // ── Guide render loop (requestAnimationFrame) ──
    const scheduleGuideRender = () => {
      if (guideRafRef.current) cancelAnimationFrame(guideRafRef.current);
      guideRafRef.current = requestAnimationFrame(() => {
        const gc = guideCanvasRef.current;
        if (!gc) return;
        const ctx = gc.getContext("2d");
        if (!ctx) return;
        clearGuides(ctx);
        const sc = editorScaleRef.current * (zoomRef.current / 100);
        if (pendingGuides.current.length > 0) {
          const nW = fabricCanvasRef.current ? (fabricCanvasRef.current as any).width  as number : 1500;
          const nH = fabricCanvasRef.current ? (fabricCanvasRef.current as any).height as number : 2100;
          drawGuides(ctx, pendingGuides.current, sc);
        }
        if (showSafeAreaRef.current) {
          const nW = fabricCanvasRef.current ? (fabricCanvasRef.current as any).width  as number : 1500;
          const nH = fabricCanvasRef.current ? (fabricCanvasRef.current as any).height as number : 2100;
          drawSafeArea(ctx, nW, nH, sc);
        }
      });
    };
    (window as any).__scheduleGuideRender = scheduleGuideRender;
    const listenerTimer = setTimeout(attachListeners, 50);

    const handleKey = async (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const cvs = fabricCanvasRef.current;
      if (!cvs) return;

      // Delete / Backspace
      if (e.key === "Delete" || e.key === "Backspace") {
        const a = cvs.getActiveObject();
        if (a && (a as any).name !== "background") {
          cvs.remove(a); cvs.discardActiveObject(); cvs.renderAll(); saveStateToHistory();
        }
        return;
      }

      // Ctrl+Z / Cmd+Z  → Undo
      if ((e.ctrlKey || e.metaKey) && e.key === "z" && !e.shiftKey) { e.preventDefault(); triggerUndo(); return; }
      // Ctrl+Y / Ctrl+Shift+Z → Redo
      if ((e.ctrlKey || e.metaKey) && (e.key === "y" || (e.shiftKey && e.key === "z"))) { e.preventDefault(); triggerRedo(); return; }

      // Ctrl+C → Copy
      if ((e.ctrlKey || e.metaKey) && e.key === "c") {
        const a = cvs.getActiveObject();
        if (a) { clipboardRef.current = await a.clone(); }
        return;
      }
      // Ctrl+V → Paste
      if ((e.ctrlKey || e.metaKey) && e.key === "v") {
        if (!clipboardRef.current) return;
        const cl = await clipboardRef.current.clone();
        cl.set({ left: (cl.left ?? 0) + 20, top: (cl.top ?? 0) + 20 });
        cvs.add(cl); cvs.setActiveObject(cl); cvs.renderAll(); saveStateToHistory();
        clipboardRef.current = cl; // next paste offsets again
        return;
      }
      // Ctrl+D → Duplicate
      if ((e.ctrlKey || e.metaKey) && e.key === "d") {
        e.preventDefault();
        const a = cvs.getActiveObject();
        if (!a) return;
        const cl = await a.clone();
        cl.set({ left: (cl.left ?? 0) + 20, top: (cl.top ?? 0) + 20 });
        cvs.add(cl); cvs.setActiveObject(cl); cvs.renderAll(); saveStateToHistory();
        return;
      }

      // Arrow keys: nudge selected object
      const NUDGE   = e.shiftKey ? 10 : 1;
      const arrowMap: Record<string, [number,number]> = {
        ArrowLeft:  [-NUDGE, 0],
        ArrowRight: [ NUDGE, 0],
        ArrowUp:    [0, -NUDGE],
        ArrowDown:  [0,  NUDGE],
      };
      if (arrowMap[e.key]) {
        e.preventDefault();
        const a = cvs.getActiveObject();
        if (a) {
          const [dx, dy] = arrowMap[e.key];
          a.set({ left: (a.left ?? 0) + dx, top: (a.top ?? 0) + dy });
          a.setCoords(); cvs.renderAll(); saveStateToHistory();
        }
      }
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      clearTimeout(listenerTimer);
      fabricCanvasRef.current?.dispose();
      window.removeEventListener("keydown", handleKey);
    };
  }, [template, saveStateToHistory, triggerUndo, triggerRedo]);


  /* ── Load admin custom elements once ── */
  useEffect(() => {
    if (customElementsLoaded) return;
    import("@/lib/adminFirestore").then(({ getAllElements }) => {
      getAllElements().then(els => {
        setCustomElements(els);
        setCustomElementsLoaded(true);
      }).catch(() => setCustomElementsLoaded(true));
    });
  }, [customElementsLoaded]);

  /* ── Add admin element image to canvas ── */
  const addCustomElement = (base64: string, name: string, isPremiumElement?: boolean) => {
    if (!fabricCanvasRef.current) return;
    if (isPremiumElement) {
      setIsPremiumTemplate(true);
    }
    const img = document.createElement("img");
    img.src = base64;
    img.onload = () => {
      const fi = new fabric.FabricImage(img, {
        left:   nativeW / 2 - 75,
        top:    nativeH / 2 - 75,
        width:  img.width,
        height: img.height,
      });
      fi.scaleToWidth(150);
      fabricCanvasRef.current?.add(fi);
      fabricCanvasRef.current?.setActiveObject(fi);
      fabricCanvasRef.current?.renderAll();
      saveStateToHistory();
    };
  };

  /* ── SAVE & GENERATE URL (with premium check for share flow) ── */
  const handleSaveAndShare = async (forceWatermark = false) => {
    if (!fabricCanvasRef.current) return;

    if (isPremiumTemplate && !premiumUnlocked && exportMode !== "free" && !forceWatermarkParam) {
      setPaymentActionType("share");
      setShowPaymentModal(true);
      return;
    }

    setSaveError(null);
    setIsSaving(true);

    try {
      // 1. Deselect + render
      setSaveStep("Preparing canvas..."); setSaveProgress(8);
      fabricCanvasRef.current.discardActiveObject();
      fabricCanvasRef.current.renderAll();

      // 2. Read canvas JSON — include custom properties (name, id, editable)
      setSaveStep("Serializing invitation data..."); setSaveProgress(18);
      const EXTRA_PROPS = ["name", "id", "editable", "backgroundColor"];
      const canvasJsonRaw = JSON.stringify((fabricCanvasRef.current as any).toJSON(EXTRA_PROPS));

      // 3. Generate preview thumbnail
      setSaveStep("Generating preview image..."); setSaveProgress(30);
      const shouldWatermark = isPremiumTemplate && !premiumUnlocked;
      const shouldApplyBranding = template?.showBranding ?? (!isPremiumTemplate || shouldWatermark);
      let previewDataUrl = "";
      try {
        previewDataUrl = await exportCanvas(
          fabricCanvasRef.current as any, 
          "jpeg", 
          shouldWatermark || forceWatermark || forceWatermarkParam,
          shouldApplyBranding
        );
      } catch (corsErr) {
        console.warn("⚠️ toDataURL blocked (CORS tainted canvas) — retrying with lower quality...", corsErr);
        // Retry at 1x — sometimes helps when the 1.2x offscreen canvas is tainted but 1x isn't
        try {
          previewDataUrl = fabricCanvasRef.current.toDataURL({ format: "jpeg", quality: 0.5, multiplier: 1 });
        } catch {
          // Last resort: generate a blank cream-colored preview so save still succeeds
          const offscreen = document.createElement("canvas");
          offscreen.width  = canvasDimensions.width;
          offscreen.height = canvasDimensions.height;
          const ctx = offscreen.getContext("2d")!;
          ctx.fillStyle = "#FBF0E3";
          ctx.fillRect(0, 0, offscreen.width, offscreen.height);
          ctx.fillStyle = "#8B4513";
          ctx.font = "bold 20px serif";
          ctx.textAlign = "center";
          ctx.fillText("Wedding Invitation", offscreen.width / 2, offscreen.height / 2);
          previewDataUrl = offscreen.toDataURL("image/jpeg", 0.8);
          console.warn("Used fallback preview (CORS issue with Supabase CDN images)");
        }
      }

      // 4. Read text metadata from canvas objects
      let currentBrideName = brideName;
      let currentGroomName    = groomName;
      let currentVenue         = venue;
      let currentVenueAddress  = venueAddress;

      fabricCanvasRef.current.getObjects().forEach((obj) => {
        if (obj.type === "textbox") {
          const name  = ((obj as any).name as string | undefined) || "";
          const text  = (obj as fabric.Textbox).text || "";
          if (name === "brideName"    || name === "bride_name")   currentBrideName   = text;
          if (name === "groomName"    || name === "groom_name")   currentGroomName   = text;
          if (name === "venueName"    || name === "venue_name" || name === "venue")  currentVenue = text;
          if (name === "venueAddress" || name === "venue_address") currentVenueAddress = text;
        }
      });

      // 5. Compress images + save to Firestore
      setSaveStep("Saving to database..."); setSaveProgress(65);

      const result = await saveInvitationToFirebase(
        templateId,
        canvasJsonRaw,
        {
          brideName:    currentBrideName,
          groomName:    currentGroomName,
          weddingDate,
          venue:        currentVenue,
          venueAddress: currentVenueAddress,
          mapsUrl,
        },
        previewDataUrl,
        nativeW,
        nativeH,
        shouldWatermark || forceWatermark || forceWatermarkParam,  // watermarked = premium + unpaid
        isPremiumTemplate,                  // isPremium flag
      );


      setSaveProgress(95);

      if (!result.success) throw new Error(result.error || "Unknown save error");

      setSaveStep("Generating URL..."); setSaveProgress(100);

      // Track successful save analytics
      trackEvent("template_save", { templateId, invitationId: result.invitationId });
      // Increment template usage count in Firestore
      incrementTemplateUsage(templateId);

      setIsSaving(false);
      setShareCenter({
        publicUrl:      result.publicUrl,
        invitationId:   result.invitationId,
        previewDataUrl,
      });

    } catch (error) {
      setIsSaving(false);
      const msg = error instanceof Error ? error.message : "Failed to save invitation";
      setSaveError(msg);
      // Track save failure
      trackEvent("save_failed", { templateId, metadata: { error: msg } });
      console.error("❌ Save error:", error);
    }
  };

  /* ── Canvas helpers ── */
  const addTextbox = (text: string, options: Partial<fabric.TextboxProps> = {}) => {
    if (!fabricCanvasRef.current) return;
    const tb = new fabric.Textbox(text, {
      left: canvasDimensions.width / 2 - 120,
      top:  canvasDimensions.height / 2 - 20,
      width: 240, fontSize: 24,
      fontFamily: "Playfair Display",
      fill: "#2C2C2C", textAlign: "center",
      ...options,
    });
    fabricCanvasRef.current.add(tb);
    fabricCanvasRef.current.setActiveObject(tb);
    fabricCanvasRef.current.renderAll();
    saveStateToHistory();
  };

  const updateSelectedProperty = (prop: string, value: string | number) => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    selectedObject.set(prop as keyof typeof selectedObject, value as never);
    // Text layout properties need dirty=true to force Fabric to re-layout
    if (
      selectedObject.type === "textbox" || selectedObject.type === "text"
    ) {
      (selectedObject as any).dirty = true;
    }
    if (prop === "fontFamily" && typeof value === "string") {
      const link = document.createElement("link");
      link.href = `https://fonts.googleapis.com/css2?family=${value.replace(/\s+/g, "+")}&display=swap`;
      link.rel = "stylesheet";
      document.head.appendChild(link);
    }
    fabricCanvasRef.current.renderAll();
    saveStateToHistory();
    // ✅ Force React re-render so controlled slider thumbs move to new position
    triggerPropRender();
  };

  const addSVGAsset = (svgContent: string) => {
    if (!fabricCanvasRef.current) return;
    fabric.loadSVGFromString(svgContent).then(({ objects, options }) => {
      const valid = objects.filter((o): o is fabric.FabricObject => o !== null);
      const group = new fabric.Group(valid, {
        left: nativeW / 2 - 75,
        top:  nativeH / 2 - 75,
        width: options.width, height: options.height,
      });
      group.scaleToWidth(150);
      fabricCanvasRef.current?.add(group);
      fabricCanvasRef.current?.setActiveObject(group);
      fabricCanvasRef.current?.renderAll();
      saveStateToHistory();
    });
  };

  const generateQRCode = async () => {
    const qrTarget = mapsUrl || (venueAddress ? `https://maps.google.com/?q=${encodeURIComponent(venueAddress)}` : "");
    if (!qrTarget || !fabricCanvasRef.current) return;
    setQrGenerating(true);
    try {
      const qrDataUrl = await QRCode.toDataURL(qrTarget, {
        width: 300, margin: 2,
        color: { dark: "#722F37", light: "#FFFFFF" },
        errorCorrectionLevel: "M",
      });
      const img = document.createElement("img");
      img.src = qrDataUrl;
      img.onload = () => {
        const fi = new fabric.FabricImage(img, {
          left: nativeW / 2 - 150,
          top:  nativeH - 500,
          width: img.width, height: img.height,
        });
        fi.scaleToWidth(300);
        const label = new fabric.Textbox("📍 Scan for Directions", {
          left: nativeW / 2 - 225,
          top:  nativeH - 160,
          width: 450, fontSize: 28,
          fontFamily: "Inter", fill: "#722F37",
          textAlign: "center", fontWeight: "600",
        });
        fabricCanvasRef.current?.add(fi, label);
        fabricCanvasRef.current?.renderAll();
        saveStateToHistory();
        setQrGenerated(true);
        setQrGenerating(false);
        // Track QR generation analytics
        trackEvent("qr_generate", { templateId });
      };
    } catch { setQrGenerating(false); }
  };

  /* ── PDF Upload — renders page 1 as background image layer ── */
  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !fabricCanvasRef.current) return;
    e.target.value = "";
    setImageWarning(null);
    setPdfLoading(true);
    try {
      const buffer = await file.arrayBuffer();
      const { pages, errors, warnings } = await parsePdfToImages(buffer, 1, 2);
      if (errors.length > 0) { setImageWarning(errors[0]); return; }
      if (pages.length === 0) { setImageWarning("No renderable pages found in PDF."); return; }
      if (warnings.length > 0) setImageWarning(warnings[0]);
      const page = pages[0];
      const img = document.createElement("img");
      img.src = page.dataUrl;
      img.onload = () => {
        const canvas = fabricCanvasRef.current!;
        // Remove any existing background image
        const existing = canvas.getObjects().find((o: any) => o.name === "background" || o.name === "bg-image");
        if (existing) canvas.remove(existing);
        const fi = new fabric.FabricImage(img, {
          left: 0, top: 0,
          width: img.width, height: img.height,
          name: "background",
          selectable: true, evented: true, hasControls: true,
        });
        fi.scaleToWidth(nativeW);
        canvas.add(fi);
        canvas.sendObjectToBack(fi);
        canvas.renderAll();
        saveStateToHistory();
      };
    } catch (err) {
      setImageWarning(err instanceof Error ? err.message : "Failed to parse PDF.");
    } finally { setPdfLoading(false); }
  };

  /* ── SVG Upload — loads as editable Fabric group ── */
  const handleSvgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !fabricCanvasRef.current) return;
    e.target.value = "";
    try {
      const text = await file.text();
      const { objects } = await fabric.loadSVGFromString(text);
      const valid = objects.filter((o): o is fabric.FabricObject => o !== null);
      if (valid.length === 0) { setImageWarning("No valid shapes found in SVG."); return; }
      const group = new fabric.Group(valid, {
        left:   nativeW  / 2 - 250,
        top:    nativeH / 2 - 250,
      });
      group.scaleToWidth(500);
      fabricCanvasRef.current.add(group);
      fabricCanvasRef.current.setActiveObject(group);
      fabricCanvasRef.current.renderAll();
      saveStateToHistory();
    } catch { setImageWarning("Failed to load SVG file."); }
  };

  /* ── Duplicate selected object ── */
  const handleDuplicate = async () => {
    if (!selectedObject || !fabricCanvasRef.current) return;
    const canvas = fabricCanvasRef.current;
    const cloned = await selectedObject.clone();
    cloned.set({
      left: (selectedObject.left ?? 0) + 24,
      top:  (selectedObject.top  ?? 0) + 24,
    });
    canvas.add(cloned);
    canvas.setActiveObject(cloned);
    canvas.renderAll();
    saveStateToHistory();
  };

  /* ── Lock / Unlock selected object ── */
  const handleLockToggle = () => {
    if (!selectedObject || !fabricCanvasRef.current) return;
    const isLocked = !!(selectedObject as any).lockMovementX;
    selectedObject.set({
      lockMovementX: !isLocked, lockMovementY: !isLocked,
      lockRotation:  !isLocked,
      lockScalingX:  !isLocked, lockScalingY: !isLocked,
      hasControls: isLocked,   // restore handles on unlock; hide on lock
      selectable:  true,        // always selectable — locked ≠ invisible
      evented:     true,        // always receive pointer events
    });
    fabricCanvasRef.current.renderAll();
    // ✅ triggerPropRender forces React re-render to update lock icon.
    // setSelectedObject(sameRef) would be a no-op (Object.is → same ref → no re-render)
    triggerPropRender();
  };

  /* ── Flip Horizontal ── */
  const handleFlipH = () => {
    if (!selectedObject || !fabricCanvasRef.current) return;
    selectedObject.set("flipX", !(selectedObject as any).flipX);
    fabricCanvasRef.current.renderAll();
    saveStateToHistory();
  };

  /* ── Flip Vertical ── */
  const handleFlipV = () => {
    if (!selectedObject || !fabricCanvasRef.current) return;
    selectedObject.set("flipY", !(selectedObject as any).flipY);
    fabricCanvasRef.current.renderAll();
    saveStateToHistory();
  };

  /* ── Bring Forward one step ── */
  const handleBringForward = () => {
    if (!selectedObject || !fabricCanvasRef.current) return;
    fabricCanvasRef.current.bringObjectForward(selectedObject);
    fabricCanvasRef.current.renderAll();
    saveStateToHistory();
  };

  /* ── Send Backward one step ── */
  const handleSendBackward = () => {
    if (!selectedObject || !fabricCanvasRef.current) return;
    fabricCanvasRef.current.sendObjectBackwards(selectedObject);
    fabricCanvasRef.current.renderAll();
    saveStateToHistory();
  };

  /* ── Save current canvas as JSON template file ── */
  const handleSaveAsJSON = () => {
    if (!fabricCanvasRef.current) return;
    const json = JSON.stringify(fabricCanvasRef.current.toJSON(), null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url  = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.download = `${templateId || "invitation"}-template.json`;
    a.href = url; a.click();
    URL.revokeObjectURL(url);
    setShowDownloadMenu(false);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !fabricCanvasRef.current) return;
    e.target.value = "";
    setImageWarning(null);

    const isSvg = file.name.toLowerCase().endsWith(".svg") || file.type === "image/svg+xml";

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const rawDataUrl = ev.target?.result as string;

      // SVG: never compress — keep as vector data URL (preserves transparency + quality)
      // Raster: compress before adding to canvas to keep save size manageable
      let dataUrl = rawDataUrl;
      if (!isSvg) {
        try {
          const originalKB = Math.round(rawDataUrl.length / 1024);
          dataUrl = await compressImage(rawDataUrl, 600, 0.65);
          const compressedKB = Math.round(dataUrl.length / 1024);
          console.log(`Photo compressed: ${originalKB}KB → ${compressedKB}KB`);
          if (compressedKB > 200) {
            setImageWarning(`Image is ${compressedKB}KB after compression. Very large photos may cause save issues.`);
          }
        } catch {
          // Use original if compression fails
        }
      }

      const img = document.createElement("img");
      img.src = dataUrl;
      img.onload = () => {
        const fi = new fabric.FabricImage(img, {
          left:   nativeW / 2 - 250,
          top:    nativeH / 2 - 250,
          width:  img.width  || 500,
          height: img.height || 500,
        });
        fi.scaleToWidth(500);
        fabricCanvasRef.current?.add(fi);
        fabricCanvasRef.current?.setActiveObject(fi);
        fabricCanvasRef.current?.renderAll();
        saveStateToHistory();
      };
      // For SVG, trigger onload manually if browser doesn't fire it for data URLs
      if (isSvg && img.complete) img.dispatchEvent(new Event("load"));
    };
    reader.readAsDataURL(file);
  };


  const handleDownload = async (fmt: "png" | "jpg" | "pdf", forceWatermark = false) => {
    if (!fabricCanvasRef.current) return;

    // ── 1. PREMIUM CHECK ────────────────────────────────────────────
    if (isPremiumTemplate && !premiumUnlocked && exportMode !== "free" && !forceWatermarkParam) {
      setPaymentActionType("download");
      setPaymentPendingFormat(fmt);
      setShowPaymentModal(true);
      return;
    }

    setIsDownloading(true);
    setShowDownloadMenu(false);

    const shouldWatermark = isPremiumTemplate && !premiumUnlocked;
    const shouldApplyBranding = template?.showBranding ?? (!isPremiumTemplate || shouldWatermark);

    try {
      const name = `wishmeinvites-${templateId}`;
      const dataUrl = await exportCanvas(
        fabricCanvasRef.current as any,
        fmt === "jpg" ? "jpeg" : fmt as any,
        shouldWatermark || forceWatermark || forceWatermarkParam,
        shouldApplyBranding
      );

      if (fmt === "png" || fmt === "jpg") {
        const a = document.createElement("a"); 
        a.download = `${name}.${fmt}`; 
        a.href = dataUrl; 
        a.click();
      } else if (fmt === "pdf") {
        const { jsPDF } = await import("jspdf");
        const multiplier = 2; // exportCanvas multiplier
        const imgW = nativeW * multiplier;
        const imgH = nativeH * multiplier;
        const pxToMm = 0.264583;
        const pdfW = imgW * pxToMm;
        const pdfH = imgH * pxToMm;
        const pdf = new jsPDF({ orientation: pdfH > pdfW ? "portrait" : "landscape", unit: "mm", format: [pdfW, pdfH] });
        pdf.addImage(dataUrl, "JPEG", 0, 0, pdfW, pdfH);
        pdf.save(`${name}.pdf`);
      }
    } catch (e) {
      console.error("Download error:", e);
      alert(e instanceof Error ? e.message : "Download failed");
    } finally {
      setIsDownloading(false);
    }
  };


  /* ── Background helpers ── */
  const applyBgColor = (color: string) => {
    if (!fabricCanvasRef.current) return;
    const canvas = fabricCanvasRef.current;
    setBgColor(color);

    // Change canvas background color ONLY — DO NOT remove the decorative bg-image.
    // The bg-image (flowers, lanterns, etc.) stays locked on top.
    // If the bg.png has transparent areas, the color will show through there.
    (canvas as any).backgroundColor = color;
    canvas.renderAll();
    saveStateToHistory();
  };

  /* ── Admin: Upload edited template to Firestore ── */
  const handleUploadTemplate = async () => {
    if (!fabricCanvasRef.current) return;
    setIsUploading(true);
    setUploadError(null);
    try {
      const cv = fabricCanvasRef.current;

      // 1. Exit any active text editing and commit changes
      cv.getObjects().forEach(obj => {
        if ((obj as any).isEditing) (obj as any).exitEditing();
      });
      cv.discardActiveObject();
      cv.renderAll();

      // 2. Small delay to let canvas fully commit all changes
      await new Promise(r => setTimeout(r, 150));
      cv.renderAll();

      // 3. Serialize canvas — include all custom props and standard text props
      const canvasJSON: Record<string, unknown> = cv.toObject([
        "name","selectable","evented","hasControls","hasBorders",
        "lockMovementX","lockMovementY","clipPath",
        "text","fontFamily","fontSize","fontWeight","fontStyle",
        "fill","textAlign","lineHeight","charSpacing",
        "underline","overline","linethrough","styles",
      ]);
      canvasJSON.width      = nativeW;
      canvasJSON.height     = nativeH;
      canvasJSON.background = (cv as any).backgroundColor || bgColor;

      // 4. Small JPEG thumbnail
      const thumb = cv.toDataURL({ format: "jpeg" as any, quality: 0.7, multiplier: 0.25 });

      // 5. Save to Firestore templates collection
      const [{ addDoc, updateDoc, doc, collection, serverTimestamp }, { db }] =
        await Promise.all([import("firebase/firestore"), import("@/lib/firebase")]);

      const isFirestoreId = templateId && templateId.length >= 20 && !templateId.includes("-");

      if (isFirestoreId) {
        await updateDoc(doc(db, "templates", templateId), {
          name:            uploadName || template?.name || "Admin Template",
          category:        uploadCategory,
          tags:            uploadTags ? uploadTags.split(",").map((t: string) => t.trim()).filter(Boolean) : (template?.tags || []),
          canvasJSON:      JSON.stringify(canvasJSON),
          thumbnailBase64: thumb,
          canvasWidth:     nativeW,
          canvasHeight:    nativeH,
          updatedAt:       serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, "templates"), {
          name:            uploadName || template?.name || "Admin Template",
          category:        uploadCategory,
          tags:            uploadTags ? uploadTags.split(",").map((t: string) => t.trim()).filter(Boolean) : [],
          canvasJSON:      JSON.stringify(canvasJSON),
          thumbnailBase64: thumb,
          canvasWidth:     nativeW,
          canvasHeight:    nativeH,
          isPublished:     true,
          createdAt:       serverTimestamp(),
          updatedAt:       serverTimestamp(),
        });
      }

      setUploadDone(true);
      setShowUploadDialog(false);
      setTimeout(() => setUploadDone(false), 4000);
    } catch (err) {
      console.error("Admin upload failed:", err);
      setUploadError("Upload failed. Check console for details.");
    } finally {
      setIsUploading(false);
    }
  };



  const applyGradientBg = (colorStops: { offset: number; color: string }[]) => {
    if (!fabricCanvasRef.current) return;
    const canvas = fabricCanvasRef.current;
    // Remove ALL background objects (rect + solid image)
    const bgObjects = canvas.getObjects().filter(
      (o: any) => o.name === "background" || o.name === "bg-image"
    );
    bgObjects.forEach((o: any) => canvas.remove(o));
    const gradient = new fabric.Gradient({
      type: "linear",
      coords: { x1: 0, y1: 0, x2: 0, y2: canvas.height! },
      colorStops,
    });
    (canvas as any).backgroundColor = gradient;
    canvas.renderAll();
    saveStateToHistory();
  };

  /* Parse a CSS linear-gradient string into Fabric.js colorStops */
  const parseCssGradient = (css: string): { offset: number; color: string }[] | null => {
    const stops: { offset: number; color: string }[] = [];
    const re = /(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))\s+(\d+(?:\.\d+)?)%/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(css)) !== null) {
      stops.push({ color: m[1], offset: parseFloat(m[2]) / 100 });
    }
    return stops.length >= 2 ? stops : null;
  };

  const handleBgImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !fabricCanvasRef.current) return;
    e.target.value = "";
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      const img = document.createElement("img");
      img.src = dataUrl;
      img.onload = () => {
        const canvas = fabricCanvasRef.current!;
        const canvas2 = fabricCanvasRef.current!;
        const bgNatW = canvas2.width!;  // canvas is at native resolution
        const fi = new fabric.FabricImage(img, {
          left: 0, top: 0,
          selectable: true, evented: true, hasControls: true,
          name: "bg-image",
        });
        // FILL: non-uniform scale so image covers canvas exactly — no gaps
        fi.set({
          left:   0,
          top:    0,
          scaleX: canvas2.width!  / img.width,
          scaleY: canvas2.height! / img.height,
        });
        (fi as any).clipPath = null;
        // Remove old bg image AND admin template background image
        const existing = canvas.getObjects().filter(
          (o: any) => o.name === "bg-image" || o.name === "background"
        );
        existing.forEach((o: any) => canvas.remove(o));
        // Clear solid background color since image replaces it
        (canvas as any).backgroundColor = "";
        setBgColor("#FFFDF0");
        // Add and push to back (Fabric v6)
        canvas.add(fi);
        canvas.sendObjectToBack(fi);
        canvas.renderAll();
        saveStateToHistory();
      };
    };
    reader.readAsDataURL(file);
  };

  const removeBgImage = () => {
    if (!fabricCanvasRef.current) return;
    const canvas = fabricCanvasRef.current;
    const existing = canvas.getObjects().find(
      (o: any) => o.name === "bg-image" || o.name === "background"
    );
    if (existing) {
      canvas.remove(existing);
      canvas.renderAll();
      saveStateToHistory();
    }
  };

  /* Memos */
  const renderedAssetList = useMemo(() => {
    if (assetCategory === "frames")      return FRAMES;
    if (assetCategory === "borders")     return BORDERS;
    if (assetCategory === "elements")    return ELEMENTS;
    return BACKGROUNDS;
  }, [assetCategory]);

  /* ── Font picker state ── */
  const [fontCategory, setFontCategory] = useState<string>("all");
  const [loadedFonts,  setLoadedFonts]  = useState<Set<string>>(new Set());

  const filteredFonts = useMemo(() => {
    let list = fontCategory === "all" ? FONTS : FONTS.filter(f => f.category === fontCategory);
    if (fontSearch.trim()) {
      list = list.filter(f => f.family.toLowerCase().includes(fontSearch.toLowerCase()));
    }
    return list.slice(0, 40);
  }, [fontSearch, fontCategory]);

  // Load fonts into browser when the list changes
  useEffect(() => {
    const toLoad = filteredFonts.filter(f => !loadedFonts.has(f.family));
    if (toLoad.length === 0) return;
    const families = toLoad.map(f => {
      const w = f.weights?.join(";") || "400";
      // Include italic variants so italic text (e.g. Lora Italic from PPTX) renders correctly
      const italW = f.weights?.map(wt => `1,${wt}`).join(";") || "1,400";
      return `family=${encodeURIComponent(f.family)}:ital,wght@0,${w.replace(/;/g, ";0,")};${italW}`;
    }).join("&");
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
    document.head.appendChild(link);
    setLoadedFonts(prev => {
      const next = new Set(prev);
      toLoad.forEach(f => next.add(f.family));
      return next;
    });
  }, [filteredFonts]);

  /* ─────────────────────────────────────────────
     SMART FIELDS — auto-detect named textbox objects
     and expose them as labeled quick-edit inputs.
  ───────────────────────────────────────────── */
  const SMART_FIELD_MAP: Record<string, { label: string; emoji: string }> = {
    // ── Bride / Groom ──
    bride_name:          { label: "Bride Name",         emoji: "👰" },
    bridename:           { label: "Bride Name",         emoji: "👰" },
    bride:               { label: "Bride Name",         emoji: "👰" },
    groom_name:          { label: "Groom Name",         emoji: "🤵" },
    groomname:           { label: "Groom Name",         emoji: "🤵" },
    groom:               { label: "Groom Name",         emoji: "🤵" },
    ampersand:           { label: "Ampersand (&)",      emoji: "&"  },
    couple_names:        { label: "Couple Names",       emoji: "💑" },
    couplenames:         { label: "Couple Names",       emoji: "💑" },
    // ── Family ──
    parent_names:        { label: "Parent Names",       emoji: "👨\u200d👩\u200d👧" },
    parentnames:         { label: "Parent Names",       emoji: "👨\u200d👩\u200d👧" },
    parents:             { label: "Parent Names",       emoji: "👨\u200d👩\u200d👧" },
    // ── Message ──
    invitation_message:  { label: "Invitation Message", emoji: "💌" },
    invitation_text:     { label: "Invitation Message", emoji: "💌" },
    invitationtext:      { label: "Invitation Message", emoji: "💌" },
    formal:              { label: "Invitation Message", emoji: "💌" },
    // ── Date / Time ──
    wedding_date:        { label: "Wedding Date",       emoji: "📅" },
    weddingdate:         { label: "Wedding Date",       emoji: "📅" },
    day_time:            { label: "Day & Time",         emoji: "🕐" },
    daytime:             { label: "Day & Time",         emoji: "🕐" },
    month:               { label: "Month",              emoji: "📅" },
    date:                { label: "Date",               emoji: "📅" },
    day_num:             { label: "Date",               emoji: "📅" },
    year:                { label: "Year",               emoji: "📅" },
    weekday:             { label: "Day of Week",        emoji: "🗓️" },
    weddingday:          { label: "Day of Week",        emoji: "🗓️" },
    time:                { label: "Time",               emoji: "🕐" },
    weddingtime:         { label: "Time",               emoji: "🕐" },
    // ── Venue ──
    venue_name:          { label: "Venue Name",         emoji: "🏛️" },
    venue:               { label: "Venue Name",         emoji: "🏛️" },
    venuename:           { label: "Venue Name",         emoji: "🏛️" },
    venue_address:       { label: "Venue Address",      emoji: "📍" },
    address:             { label: "Venue Address",      emoji: "📍" },
    venueaddress:        { label: "Venue Address",      emoji: "📍" },
    // ── RSVP / Other ──
    rsvp_note:           { label: "RSVP Note",          emoji: "📩" },
    rsvp:                { label: "RSVP Note",          emoji: "📩" },
    heading:             { label: "Heading",            emoji: "✨" },
    subheading:          { label: "Sub Heading",        emoji: "✨" },
  };

  const detectSmartFields = (canvas: fabric.Canvas) => {
    const fields: { name: string; label: string; value: string; emoji: string }[] = [];
    const seenLabels = new Set<string>();
    canvas.getObjects().forEach(obj => {
      if (obj.type !== "textbox") return;
      const rawName = (obj as any).name as string | undefined;
      const rawId   = (obj as any).id   as string | undefined;
      const key = [rawName, rawId]
        .filter(Boolean)
        .map(s => s!.toLowerCase().replace(/[-\s]/g, "_"))
        .find(k => SMART_FIELD_MAP[k]);
      if (!key) return;
      const meta = SMART_FIELD_MAP[key];
      if (seenLabels.has(meta.label)) return;
      seenLabels.add(meta.label);
      const fabricName = rawName || rawId || key;
      fields.push({ name: fabricName, label: meta.label, value: (obj as fabric.Textbox).text || "", emoji: meta.emoji });
    });

    // ✅ Fallback for PPTX templates: if no named fields detected, show ALL textboxes
    // This happens when text objects are named text_1, text_2, parent_names etc.
    if (fields.length === 0) {
      let idx = 0;
      canvas.getObjects().forEach(obj => {
        if (obj.type !== "textbox") return;
        const text = (obj as fabric.Textbox).text || "";
        if (!text.trim()) return;
        const rawName = ((obj as any).name as string | undefined) ?? `text_${++idx}`;
        // Check SMART_FIELD_MAP with the raw name (already normalized at parse time)
        const mapKey = rawName.toLowerCase().replace(/[-\s]/g, "_");
        const meta = SMART_FIELD_MAP[mapKey];
        const label = meta?.label ?? rawName.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
        const emoji = meta?.emoji ?? "✏️";
        if (!seenLabels.has(label)) {
          seenLabels.add(label);
          fields.push({ name: rawName, label, value: text, emoji });
        }
      });
    }
    setSmartFields(fields);
  };

  const updateSmartField = (fieldName: string, newValue: string) => {
    if (!fabricCanvasRef.current) return;
    // Find by name OR id
    const obj = fabricCanvasRef.current.getObjects().find(o => {
      const n = (o as any).name as string | undefined;
      const id = (o as any).id   as string | undefined;
      return (n === fieldName || id === fieldName) && o.type === "textbox";
    }) as fabric.Textbox | undefined;
    if (!obj) return;
    obj.set("text", newValue);
    setSmartFields(prev => prev.map(f => f.name === fieldName ? { ...f, value: newValue } : f));
    fabricCanvasRef.current.renderAll();
    saveStateToHistory();
  };

  /** Update every canvas textbox whose name matches, then re-render */
  const updateCanvasObjectText = (objectName: string, text: string) => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    let found = false;
    canvas.getObjects().forEach(o => {
      if (o.type === "textbox" && (o as any).name === objectName) {
        (o as fabric.Textbox).set("text", text);
        found = true;
      }
    });
    if (found) { canvas.renderAll(); saveStateToHistory(); }
  };

  /** Parse ISO date string (YYYY-MM-DD) → update weddingDay, weddingDate, weddingMonthYear canvas objects */
  const applyDateToCanvas = (iso: string) => {
    if (!iso) return;
    // Add noon time to avoid timezone shifting the date
    const d = new Date(iso + "T12:00:00");
    if (isNaN(d.getTime())) return;
    const dayNum    = d.getDate().toString();
    const monthYear = d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    const weekday   = d.toLocaleDateString("en-US", { weekday: "long" });
    updateCanvasObjectText("weddingDate",       dayNum);
    updateCanvasObjectText("weddingMonthYear",  monthYear);
    updateCanvasObjectText("weddingDay",        weekday);
  };

  /**
   * CONFIG_FIELD_DEFS — defines every possible "Details" sidebar field.
   * canvasNames: the object .name values that indicate this field exists.
   * type: input type for the field UI.
   */
  const CONFIG_FIELD_DEFS = [
    {
      id: "brideName",
      label: "Bride Name", emoji: "👰", type: "text" as const,
      canvasNames: ["bridename", "bride_name", "bride"],
      getValue: () => brideName,
      onChange: (v: string) => { setBrideName(v); updateCanvasObjectText("brideName", v); },
    },
    {
      id: "groomName",
      label: "Groom Name", emoji: "🤵", type: "text" as const,
      canvasNames: ["groomname", "groom_name", "groom"],
      getValue: () => groomName,
      onChange: (v: string) => { setGroomName(v); updateCanvasObjectText("groomName", v); },
    },
    {
      id: "venueName",
      label: "Venue Name", emoji: "🏛️", type: "text" as const,
      canvasNames: ["venuename", "venue_name", "venue"],
      getValue: () => venue,
      onChange: (v: string) => { setVenue(v); updateCanvasObjectText("venueName", v); },
    },
    {
      id: "weddingDate",
      label: "Wedding Date", emoji: "📅", type: "date" as const,
      // present if ANY of the three date-related objects exist
      canvasNames: ["weddingdate", "weddingmonthyear", "weddingday", "wedding_date", "date", "month", "weekday"],
      getValue: () => weddingDate,
      onChange: (v: string) => { setWeddingDate(v); applyDateToCanvas(v); },
      hint: "Updates day number, month/year & weekday on canvas",
    },
    {
      id: "weddingTime",
      label: "Wedding Time", emoji: "🕐", type: "text" as const,
      canvasNames: ["weddingtime", "wedding_time", "time", "daytime", "day_time"],
      getValue: () => weddingTime,
      onChange: (v: string) => { setWeddingTime(v); updateCanvasObjectText("weddingTime", v); },
      placeholder: "At Four O'Clock in the Evening",
    },
    {
      id: "venueAddress",
      label: "Full Address", emoji: "📍", type: "textarea" as const,
      canvasNames: ["venueaddress", "venue_address", "address"],
      getValue: () => venueAddress,
      onChange: (v: string) => { setVenueAddress(v); updateCanvasObjectText("venueAddress", v); },
    },
    {
      id: "invitationMessage",
      label: "Invitation Message", emoji: "💌", type: "textarea" as const,
      canvasNames: ["invitationmessage", "invitation_message", "invitation_text", "invitationtext", "formal"],
      getValue: () => "",
      onChange: (v: string) => { updateCanvasObjectText("invitationMessage", v); },
    },
    {
      id: "footerMessage",
      label: "Footer Message", emoji: "✨", type: "text" as const,
      canvasNames: ["footermessage", "footer_message", "footer"],
      getValue: () => "",
      onChange: (v: string) => { updateCanvasObjectText("footerMessage", v); },
    },
    {
      id: "rsvpContact",
      label: "RSVP Contact", emoji: "📩", type: "text" as const,
      canvasNames: ["rsvpcontact", "rsvp_contact", "rsvp", "rsvp_note"],
      getValue: () => "",
      onChange: (v: string) => { updateCanvasObjectText("rsvpContact", v); },
    },
    {
      id: "brideParents",
      label: "Bride's Parents", emoji: "👨‍👩‍👧", type: "textarea" as const,
      canvasNames: ["brideparents", "bride_parents"],
      getValue: () => "",
      onChange: (v: string) => { updateCanvasObjectText("brideParents", v); },
    },
    {
      id: "groomParents",
      label: "Groom's Parents", emoji: "👨‍👩‍👦", type: "textarea" as const,
      canvasNames: ["groomparents", "groom_parents"],
      getValue: () => "",
      onChange: (v: string) => { updateCanvasObjectText("groomParents", v); },
    },
  ] as const;

  /** Scan canvas objects to detect which config fields exist in this template */
  const detectConfigFields = (canvas: fabric.Canvas) => {
    const canvasObjNames = canvas.getObjects()
      .filter(o => o.type === "textbox")
      .map(o => ((o as any).name as string || "").toLowerCase().replace(/[-\s]/g, ""));

    const found = new Set<string>();
    for (const def of CONFIG_FIELD_DEFS) {
      if (def.canvasNames.some(n => canvasObjNames.includes(n.replace(/[-_\s]/g, "")))) {
        found.add(def.id);
      }
    }
    setDetectedConfigFields(found);
  };

  /** Fetch current text value of a named canvas textbox */
  const getCanvasObjectText = (objectName: string): string => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return "";
    const obj = canvas.getObjects().find(
      o => o.type === "textbox" && (o as any).name === objectName
    ) as fabric.Textbox | undefined;
    return obj?.text || "";
  };

  const SIDEBAR_TABS = [
    { id: "text"       as SidebarTab, icon: <Type className="w-5 h-5" />,       label: "Text"    },
    { id: "assets"     as SidebarTab, icon: <Sparkles className="w-5 h-5" />,   label: "Decor"   },
    { id: "background" as SidebarTab, icon: <PaintBucket className="w-5 h-5" />,label: "BG"      },
    { id: "upload"     as SidebarTab, icon: <ImageIcon className="w-5 h-5" />,  label: "Photo"   },
    { id: "qrcode"     as SidebarTab, icon: <QrCode className="w-5 h-5" />,     label: "QR"      },
    { id: "config"     as SidebarTab, icon: <Settings className="w-5 h-5" />,   label: "Details" },
  ];

  /* ── Sidebar panel renderer ── */
  const renderSidebarContent = (tab: SidebarTab) => {
    switch (tab) {

      /* TEXT */
      case "text": return (
        <div className="flex flex-col gap-5">

          {/* ── SMART FIELDS — auto-detected named fields ── */}
          {smartFields.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#722F37] to-[#B76E79] flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-[10px] font-bold">✦</span>
                </div>
                <div>
                  <h3 className="font-heading font-extrabold text-sm text-[#722F37] leading-none">Quick Edit Fields</h3>
                  <p className="text-[10px] text-zinc-400 mt-0.5">Auto-detected from this template</p>
                </div>
              </div>
              <div className="flex flex-col gap-2.5">
                {smartFields.map(field => (
                  <div key={field.name}>
                    <label className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">
                      <span>{field.emoji}</span>
                      <span>{field.label}</span>
                    </label>
                    {field.value.includes("\n") ? (
                      <textarea
                        value={field.value}
                        onChange={e => updateSmartField(field.name, e.target.value)}
                        rows={2}
                        className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#722F37]/30 focus:border-[#722F37]/50 resize-none transition-all bg-white"
                      />
                    ) : (
                      <input
                        type="text"
                        value={field.value}
                        onChange={e => updateSmartField(field.name, e.target.value)}
                        className="w-full px-3 py-2.5 text-sm border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#722F37]/30 focus:border-[#722F37]/50 transition-all bg-white"
                      />
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-3 p-2.5 bg-amber-50 border border-amber-100 rounded-xl">
                <p className="text-[10px] text-amber-700 leading-relaxed">
                  💡 <strong>Tip:</strong> These fields sync directly to canvas objects. Click any object on canvas to change font, color, or size in the properties panel.
                </p>
              </div>
            </div>
          )}

          {smartFields.length > 0 && <div className="border-t border-zinc-100" />}

          {/* ── Quick Wedding Presets ── */}
          <div>
            <h3 className="font-heading font-extrabold text-base text-[#722F37] mb-1">Wedding Text Presets</h3>
            <p className="text-xs text-zinc-400 mb-3">One-click insert — editable after adding</p>
            <div className="grid grid-cols-1 gap-2">
              {[
                { label: "💑 Couple Names",  text: "Sarah & James",                   style: { fontSize: 42, fontFamily: "Great Vibes",        fill: "#722F37", textAlign: "center", fontWeight: "normal" } },
                { label: "👰 Bride Name",    text: "Sarah Elizabeth",                  style: { fontSize: 32, fontFamily: "Cormorant Garamond", fill: "#722F37", textAlign: "center", fontStyle: "italic" } },
                { label: "🤵 Groom Name",   text: "James William",                    style: { fontSize: 32, fontFamily: "Cormorant Garamond", fill: "#2C2C2C", textAlign: "center", fontStyle: "italic" } },
                { label: "📅 Wedding Date", text: "Saturday, 25th December 2025",     style: { fontSize: 16, fontFamily: "Cinzel",            fill: "#2C2C2C", textAlign: "center", fontWeight: "bold",   letterSpacing: 2 } },
                { label: "📍 Venue Name",   text: "Grand Ballroom, The Royal Hotel",  style: { fontSize: 14, fontFamily: "Playfair Display",   fill: "#2C2C2C", textAlign: "center" } },
                { label: "🏠 Venue Address",text: "123 Wedding Lane, Mumbai 400001",  style: { fontSize: 11, fontFamily: "Inter",             fill: "#666666", textAlign: "center" } },
                { label: "✨ Heading",       text: "Wedding Invitation",               style: { fontSize: 24, fontFamily: "Playfair Display",   fill: "#722F37", textAlign: "center", fontWeight: "bold"   } },
                { label: "🙏 Blessing",     text: "Together with the blessings\nof their families", style: { fontSize: 13, fontFamily: "Cormorant Garamond", fill: "#555555", textAlign: "center", fontStyle: "italic" } },
                { label: "📋 RSVP",         text: "RSVP by 15th December 2025",       style: { fontSize: 11, fontFamily: "Inter",             fill: "#888888", textAlign: "center" } },
                { label: "💫 Calligraphy",  text: "With Joy & Love",                  style: { fontSize: 28, fontFamily: "Allura",            fill: "#B76E79", textAlign: "center" } },
              ].map(({ label, text, style }) => (
                <button key={label}
                  onClick={() => addTextbox(text, style as Partial<fabric.TextboxProps>)}
                  className="w-full text-left px-4 py-3 bg-white border border-zinc-100 hover:border-[#722F37]/40 hover:bg-rose-50/30 rounded-xl transition-all shadow-sm group flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-zinc-400 group-hover:text-[#722F37] transition-colors">{label}</span>
                    <p className="text-[13px] text-zinc-700 mt-0.5 leading-snug" style={{ fontFamily: `"${(style as any).fontFamily}", serif`, fontStyle: (style as any).fontStyle, fontWeight: (style as any).fontWeight }}>
                      {text.split("\n")[0]}
                    </p>
                  </div>
                  <span className="text-[#722F37] opacity-0 group-hover:opacity-100 transition-opacity text-lg">+</span>
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-zinc-100" />

          {/* Font Picker */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Font Style</h4>
              {(!selectedObject || selectedObjectType !== "textbox") &&
                <span className="text-[10px] text-amber-600 font-bold bg-amber-50 px-2 py-0.5 rounded-full">Select text first</span>}
            </div>

            {/* Search */}
            <input type="text" placeholder="Search fonts..." value={fontSearch}
              onChange={e => setFontSearch(e.target.value)}
              className="w-full p-2.5 border border-zinc-200 rounded-lg text-xs mb-2.5 focus:outline-none focus:ring-1 focus:ring-[#722F37]" />

            {/* Category tabs */}
            <div className="flex gap-1.5 overflow-x-auto pb-1.5 mb-2.5 scrollbar-none">
              {[{ value: "all", label: "All" }, ...FONT_CATEGORIES].map(cat => (
                <button key={cat.value} onClick={() => setFontCategory(cat.value)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap transition-all flex-shrink-0 border ${
                    fontCategory === cat.value
                      ? "bg-[#722F37] text-white border-[#722F37]"
                      : "bg-white text-zinc-500 border-zinc-200 hover:border-[#722F37]/30"}`}>
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Font grid — each name shown in its OWN font with preview */}
            <div className="flex flex-col gap-1 max-h-72 overflow-y-auto pr-0.5">
              {filteredFonts.map(font => {
                const isActive = (selectedObject as fabric.Textbox)?.fontFamily === font.family;
                const isDisabled = !selectedObject || selectedObjectType !== "textbox";
                return (
                  <button
                    key={font.family}
                    onClick={async () => {
                      if (isDisabled) return;
                      await loadGoogleFont(font.family, font.weights);
                      updateSelectedProperty("fontFamily", font.family);
                    }}
                    disabled={isDisabled}
                    className={`w-full text-left px-3 py-3 rounded-xl border transition-all ${
                      isDisabled
                        ? "opacity-40 cursor-not-allowed border-zinc-100 bg-white"
                        : isActive
                          ? "border-[#722F37] bg-[#722F37]/8 shadow-sm"
                          : "bg-white border-zinc-100 hover:border-[#722F37]/40 hover:bg-[#722F37]/3"}`}
                  >
                    {/* Preview text in the font */}
                    <span
                      style={{ fontFamily: `"${font.family}", serif` }}
                      className={`text-base leading-snug block ${isActive ? "text-[#722F37]" : "text-[#2C2C2C]"}`}
                    >
                      Sarah &amp; James
                    </span>
                    <div className="flex items-center justify-between mt-0.5">
                      <span className="text-[9px] text-zinc-400 font-sans">{font.family}</span>
                      <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full capitalize ${
                        font.category === "wedding" ? "bg-rose-50 text-rose-500" :
                        font.category === "luxury"  ? "bg-yellow-50 text-yellow-600" :
                        font.category === "tamil" || font.category === "hindi" ? "bg-purple-50 text-purple-500" :
                        font.category === "calligraphy" || font.category === "script" ? "bg-blue-50 text-blue-500" :
                        "bg-zinc-100 text-zinc-400"
                      }`}>{font.category}</span>
                    </div>
                  </button>
                );
              })}
              {filteredFonts.length === 0 && (
                <p className="text-xs text-zinc-400 text-center py-4 font-medium">No fonts found</p>
              )}
            </div>
          </div>
        </div>
      );


      /* ASSETS */
      case "assets": {
        const ELEM_CATS = ["all", ...Array.from(new Set(customElements.map(e => e.category)))];
        const visibleCustom = customElementsCat === "all"
          ? customElements
          : customElements.filter(e => e.category === customElementsCat);
        return (
          <div className="flex flex-col gap-4">
            {/* ── Admin Custom Elements ── */}
            {customElements.length > 0 && (
              <div>
                <h3 className="font-heading font-extrabold text-lg text-[#722F37] mb-1">Custom Elements</h3>
                <p className="text-xs text-zinc-500 mb-3">Uploaded by admin — click to add to canvas</p>
                {/* Category tabs */}
                <div className="flex gap-1.5 overflow-x-auto pb-1.5 mb-3 scrollbar-none">
                  {ELEM_CATS.map(cat => (
                    <button key={cat} onClick={() => setCustomElementsCat(cat)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap flex-shrink-0 border transition-all capitalize ${
                        customElementsCat === cat
                          ? "bg-[#722F37] text-white border-[#722F37]"
                          : "bg-white text-zinc-500 border-zinc-200 hover:border-[#722F37]/30"}`}>
                      {cat}
                    </button>
                  ))}
                </div>
                {/* Grid */}
                <div className="grid grid-cols-3 gap-2 max-h-52 overflow-y-auto">
                  {visibleCustom.map(el => (
                    <button key={el.id} onClick={() => addCustomElement(el.imageBase64, el.name)}
                      className="border border-zinc-100 hover:border-[#722F37]/50 rounded-xl p-1.5 bg-white flex flex-col items-center justify-center cursor-pointer transition-all aspect-square shadow-sm hover:shadow hover:scale-105 active:scale-95">
                      <img src={el.imageBase64} alt={el.name} className="w-full h-full object-contain" />
                      <span className="text-[8px] text-zinc-400 mt-1 truncate w-full text-center font-semibold">{el.name}</span>
                    </button>
                  ))}
                </div>
                <div className="border-t border-zinc-100 my-3" />
              </div>
            )}
            {!customElementsLoaded && (
              <div className="flex items-center gap-2 text-xs text-zinc-400 py-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />Loading elements...
              </div>
            )}
            {/* Built-in decorations */}
            <h3 className="font-heading font-extrabold text-lg text-[#722F37] mb-1">Decorations</h3>
            <p className="text-xs text-zinc-500 mb-1">Wedding ornaments and decorative elements</p>
            <div className="grid grid-cols-2 gap-1.5 mb-2">
              {(["elements","frames","borders","backgrounds"] as const).map((cat) => (
                <button key={cat} onClick={() => setAssetCategory(cat)}
                  className={`py-2 rounded-lg text-[11px] font-bold border transition-all
                    ${assetCategory === cat
                      ? "bg-[#722F37] border-[#722F37] text-white shadow"
                      : "bg-white border-zinc-200 text-zinc-500 hover:border-[#722F37]/30"}`}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 max-h-80 overflow-y-auto">
              {renderedAssetList.map((asset: AssetItem) => (
                <div key={asset.id}
                  onClick={() =>
                    asset.category === "backgrounds"
                      ? (() => {
                          // Properly apply background color or gradient using shared helpers
                          if (asset.content.startsWith("#")) {
                            applyBgColor(asset.content);
                          } else {
                            // Parse CSS gradient (e.g. "linear-gradient(135deg, #F4D7DA 0%, #DCAE96 100%)")
                            const stops = parseCssGradient(asset.content);
                            if (stops) {
                              applyGradientBg(stops);
                            } else {
                              applyBgColor("#FFFDF0");
                            }
                          }
                        })()
                      : addSVGAsset(asset.content)
                  }
                  className="border border-zinc-200 hover:border-[#722F37]/50 rounded-xl p-2 bg-white flex flex-col items-center justify-center cursor-pointer transition-all aspect-square shadow-sm hover:shadow">
                  {asset.category === "backgrounds"
                    ? <div className="w-full h-full rounded-lg" style={{ background: asset.content }} />
                    : <div className="w-full h-full [&>svg]:w-full [&>svg]:h-full text-zinc-700" dangerouslySetInnerHTML={{ __html: asset.content }} />}
                  <span className="text-[9px] text-zinc-400 mt-1 text-center truncate w-full font-semibold">{asset.name}</span>
                </div>
              ))}
            </div>
          </div>
        );
      }

      /* UPLOAD */
      case "upload": return (
        <div className="flex flex-col gap-5">
          <div>
            <h3 className="font-heading font-extrabold text-lg text-[#722F37] mb-1">Add Media</h3>
            <p className="text-xs text-zinc-500">Upload photos, PDFs or SVG files. Images are auto-compressed.</p>
          </div>

          {imageWarning && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-800 font-semibold">
              <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
              {imageWarning}
            </div>
          )}

          {/* Photo upload */}
          <div>
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">📷 Photo (JPG / PNG / WebP)</p>
            <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-[#D4AF37]/40 hover:border-[#722F37]/50 rounded-2xl p-6 cursor-pointer transition-all bg-[#FFFDF0] hover:bg-white text-center">
              <ImageIcon className="w-8 h-8 text-[#D4AF37]" />
              <div>
                <p className="text-sm font-bold text-[#722F37]">Click to Upload Photo</p>
                <p className="text-xs text-zinc-400 mt-0.5">Auto-compressed · placed on canvas</p>
              </div>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
          </div>

          {/* PDF import */}
          <div>
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">📄 PDF Template</p>
            <label className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-2xl p-6 cursor-pointer transition-all text-center ${
              pdfLoading ? "border-blue-300 bg-blue-50" : "border-purple-200 hover:border-purple-400 bg-purple-50/30 hover:bg-white"
            }`}>
              {pdfLoading
                ? <><Loader2 className="w-8 h-8 text-purple-400 animate-spin" /><p className="text-sm font-bold text-purple-600">Rendering PDF...</p></>
                : <><FilePlus className="w-8 h-8 text-purple-400" />
                    <div>
                      <p className="text-sm font-bold text-purple-700">Import PDF Template</p>
                      <p className="text-xs text-zinc-400 mt-0.5">Page 1 becomes background layer</p>
                    </div>
                  </>}
              <input type="file" accept=".pdf,application/pdf" onChange={handlePdfUpload} className="hidden" disabled={pdfLoading} />
            </label>
          </div>

          {/* SVG upload */}
          <div>
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">🎨 SVG Vector</p>
            <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-emerald-200 hover:border-emerald-400 rounded-2xl p-6 cursor-pointer transition-all bg-emerald-50/30 hover:bg-white text-center">
              <Palette className="w-8 h-8 text-emerald-400" />
              <div>
                <p className="text-sm font-bold text-emerald-700">Upload SVG File</p>
                <p className="text-xs text-zinc-400 mt-0.5">Placed as editable vector group</p>
              </div>
              <input type="file" accept=".svg,image/svg+xml" onChange={handleSvgUpload} className="hidden" />
            </label>
          </div>

          <div className="p-3.5 bg-blue-50 border border-blue-100 rounded-xl text-xs text-zinc-600 space-y-1">
            <p className="font-bold text-blue-700 mb-1">💡 Storage Tips</p>
            <p className="text-zinc-500">• Photos are <strong>compressed</strong> inside the Firestore document</p>
            <p className="text-zinc-500">• PDFs render at 2× resolution for crispness</p>
            <p className="text-zinc-500">• For best results use files under <strong>1MB</strong></p>
          </div>
        </div>
      );

      /* QR CODE */
      case "qrcode": return (
        <div className="flex flex-col gap-4">
          <h3 className="font-heading font-extrabold text-lg text-[#722F37] mb-1">Venue QR Code</h3>
          <p className="text-xs text-zinc-500">Generate a scannable QR code for your venue. Guests scan it to open directions instantly.</p>

          {/* Option 1: Google Maps URL */}
          <div>
            <label className="text-[10px] font-bold text-zinc-400 block mb-1.5 uppercase tracking-wider">
              Google Maps Link <span className="text-zinc-300 normal-case font-normal">(preferred)</span>
            </label>
            <input type="url" placeholder="https://maps.google.com/?q=..." value={mapsUrl}
              onChange={(e) => setMapsUrl(e.target.value)}
              className="w-full p-3 bg-white border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-[#722F37]" />
            <p className="text-[10px] text-zinc-400 mt-1.5 font-medium leading-relaxed">
              1. Open Google Maps → Search your venue<br/>
              2. Tap Share → Copy Link → Paste above
            </p>
          </div>

          {/* Option 2: Address */}
          <div>
            <label className="text-[10px] font-bold text-zinc-400 block mb-1.5 uppercase tracking-wider">
              Or Venue Address
            </label>
            <input type="text" placeholder="123 Palace Road, Chennai, TN 600001"
              value={venueAddress}
              onChange={(e) => {
                setVenueAddress(e.target.value);
                if (!mapsUrl || mapsUrl === "https://maps.google.com") {
                  setMapsUrl(`https://maps.google.com/?q=${encodeURIComponent(e.target.value)}`);
                }
              }}
              className="w-full p-3 bg-white border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-[#722F37]" />
          </div>

          <button onClick={generateQRCode} disabled={qrGenerating || (!mapsUrl && !venueAddress)}
            className="w-full py-3.5 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white text-sm font-bold rounded-xl hover:shadow-md transition-all disabled:opacity-50 flex items-center justify-center gap-2">
            {qrGenerating
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</>
              : <><QrCode className="w-4 h-4" /> Generate &amp; Place QR Code</>}
          </button>

          {qrGenerated && (
            <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center gap-2.5 text-xs text-emerald-700 font-semibold">
              <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              QR code placed on canvas — drag to reposition, resize as needed!
            </div>
          )}

          <div className="p-3.5 bg-blue-50 border border-blue-100 rounded-xl text-xs text-zinc-600 leading-relaxed">
            <p className="font-bold text-blue-700 mb-1">💡 QR Code Tips</p>
            <p className="text-zinc-500">• Drag and resize the QR code anywhere on the canvas</p>
            <p className="text-zinc-500 mt-0.5">• Guests scan it with any camera to open Google Maps</p>
            <p className="text-zinc-500 mt-0.5">• Works on iPhone and Android without an app</p>
          </div>
        </div>
      );

      /* DETAILS — fully dynamic based on detected canvas objects */
      case "config": {
        // Which fields to show: detected from canvas. Fall back to all if nothing detected.
        const visibleFields = detectedConfigFields.size > 0
          ? CONFIG_FIELD_DEFS.filter(def => detectedConfigFields.has(def.id))
          : CONFIG_FIELD_DEFS.slice(0, 6); // show first 6 (core fields) as default

        // For dynamic fields, read current canvas value if our state doesn't have it
        const getFieldValue = (def: typeof CONFIG_FIELD_DEFS[number]): string => {
          const stateVal = def.getValue();
          if (stateVal) return stateVal;
          // Fallback: read directly from canvas
          return getCanvasObjectText(
            def.canvasNames[0].replace(/[-_]/g, "")
              // restore camelCase for lookup
              .replace(/(\w)(\w+)/g, (_, a, b) => a.toUpperCase() + b)
          );
        };

        // Local state for dynamic field values (canvas text → input)
        return (
          <div className="flex flex-col gap-4">
            <h3 className="font-heading font-extrabold text-lg text-[#722F37] mb-1">Event Details</h3>
            <p className="text-xs text-zinc-500 mb-1">
              {detectedConfigFields.size > 0
                ? `${visibleFields.length} field${visibleFields.length !== 1 ? "s" : ""} detected in this template`
                : "Edit fields — canvas updates instantly"}
            </p>

            {visibleFields.map((def) => {
              // Read value from canvas in real-time for dynamic fields
              const canvasVal = getCanvasObjectText(
                def.canvasNames[0].replace(/[-_]/g, "")
              );
              const displayVal = def.getValue() || canvasVal;

              return (
                <div key={def.id}>
                  <label className="text-[10px] font-bold text-zinc-400 block mb-1.5 uppercase tracking-wider flex items-center gap-1">
                    <span>{def.emoji}</span> {def.label}
                  </label>

                  {def.type === "textarea" ? (
                    <textarea
                      defaultValue={displayVal}
                      onChange={(e) => def.onChange(e.target.value)}
                      rows={2}
                      placeholder={(def as any).placeholder || ""}
                      className="w-full p-2.5 bg-white border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-[#722F37] resize-none"
                    />
                  ) : def.type === "date" ? (
                    <>
                      <input type="date"
                        defaultValue={displayVal}
                        onChange={(e) => def.onChange(e.target.value)}
                        className="w-full p-2.5 bg-white border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-[#722F37]" />
                      {(def as any).hint && (
                        <p className="text-[10px] text-zinc-400 mt-1">{(def as any).hint}</p>
                      )}
                    </>
                  ) : (
                    <input type="text"
                      defaultValue={displayVal}
                      onChange={(e) => def.onChange(e.target.value)}
                      placeholder={(def as any).placeholder || ""}
                      className="w-full p-2.5 bg-white border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-[#722F37]"
                    />
                  )}
                </div>
              );
            })}

            {/* Always show Maps + Google Maps link */}
            <div>
              <label className="text-[10px] font-bold text-zinc-400 block mb-1.5 uppercase tracking-wider flex items-center gap-1">
                🗺️ Google Maps Link
              </label>
              <input type="url" value={mapsUrl} onChange={(e) => setMapsUrl(e.target.value)}
                placeholder="https://maps.google.com/?q=..."
                className="w-full p-2.5 bg-white border border-zinc-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-[#722F37]" />
            </div>

            {detectedConfigFields.size === 0 && (
              <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-700">
                💡 No named text fields detected in this template. Add a textbox with a name like <strong>brideName</strong>, <strong>weddingTime</strong>, or <strong>venueAddress</strong> for it to appear here automatically.
              </div>
            )}

            {detectedConfigFields.size > 0 && (
              <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-700">
                ✅ Fields auto-detected from this template. Each field updates the canvas instantly.
              </div>
            )}
          </div>
        );
      }

      /* BACKGROUND */
      case "background": {
        const bgObj = fabricCanvasRef.current?.getObjects().find(
          (o: any) => o.name === "bg-image" || o.name === "background"
        ) as any | undefined;
        const bgOpacity = bgObj ? Math.round((bgObj.opacity ?? 1) * 100) : 100;

        const resetBgPosition = () => {
          if (!fabricCanvasRef.current || !bgObj) return;
          const canvas = fabricCanvasRef.current;
          const el = bgObj._element as HTMLImageElement | null;
          // Use Fabric's own width/height (natural dims) — more reliable than el.naturalWidth
          const natW = (bgObj.width > 0 ? bgObj.width : (el?.naturalWidth  || canvas.width!));
          const natH = (bgObj.height > 0 ? bgObj.height : (el?.naturalHeight || canvas.height!));
          // CONTAIN fit: full image visible, no cropping
          const contain = Math.min(canvas.width! / natW, canvas.height! / natH);
          bgObj.set({
            left:   (canvas.width!  - natW * contain) / 2,
            top:    (canvas.height! - natH * contain) / 2,
            scaleX: contain, scaleY: contain, opacity: 1, angle: 0,
          });
          // No clipPath needed — contain keeps image inside canvas
          bgObj.clipPath = null;
          canvas.sendObjectToBack(bgObj);
          canvas.renderAll();
          saveStateToHistory();
        };


        const setBgOpacity = (val: number) => {
          if (!fabricCanvasRef.current || !bgObj) return;
          bgObj.set("opacity", val / 100);
          fabricCanvasRef.current.renderAll();
          saveStateToHistory();
        };

        const sendBgToBack = () => {
          if (!fabricCanvasRef.current || !bgObj) return;
          fabricCanvasRef.current.sendObjectToBack(bgObj);
          fabricCanvasRef.current.discardActiveObject();
          fabricCanvasRef.current.renderAll();
          saveStateToHistory();
        };

        return (
        <div className="flex flex-col gap-5">
          <div>
            <h3 className="font-heading font-extrabold text-lg text-[#722F37] mb-1">Background</h3>
            <p className="text-xs text-zinc-500">Edit the canvas background — color, gradient, or image</p>
          </div>

          {/* ── Background Image Controls (when a bg image exists) ── */}
          {bgObj && (
            <div className="bg-gradient-to-br from-[#722F37]/5 to-[#D4AF37]/5 border border-[#722F37]/15 rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-md bg-[#722F37] flex items-center justify-center flex-shrink-0">
                  <FileImage className="w-3 h-3 text-white" />
                </div>
                <p className="text-xs font-extrabold text-[#722F37]">Background Image — Active</p>
              </div>
              <p className="text-[10px] text-zinc-500 leading-relaxed">
                🖱️ <strong>Click the background</strong> on canvas to select it — then drag, resize, or rotate it freely.
              </p>
              {/* Opacity slider */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Opacity</p>
                  <span className="text-xs font-bold text-zinc-600">{bgOpacity}%</span>
                </div>
                <input type="range" min={10} max={100} defaultValue={bgOpacity}
                  onChange={e => setBgOpacity(Number(e.target.value))}
                  className="w-full accent-[#722F37] cursor-pointer" />
              </div>
              {/* Actions */}
              <div className="grid grid-cols-2 gap-2">
                <button onClick={resetBgPosition}
                  className="py-2 text-[11px] font-bold bg-white border border-zinc-200 text-zinc-600 rounded-xl hover:border-[#722F37]/40 hover:text-[#722F37] transition-all">
                  ↩ Reset Position
                </button>
                <button onClick={sendBgToBack}
                  className="py-2 text-[11px] font-bold bg-white border border-zinc-200 text-zinc-600 rounded-xl hover:border-[#722F37]/40 hover:text-[#722F37] transition-all">
                  ⬇ Send to Back
                </button>
              </div>
              {/* Replace image */}
              <label className="flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-[#722F37]/30 rounded-xl cursor-pointer hover:border-[#722F37]/60 hover:bg-[#722F37]/5 transition-all">
                <FileImage className="w-4 h-4 text-[#722F37]" />
                <span className="text-xs font-bold text-[#722F37]">Replace Background Image</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleBgImageUpload} />
              </label>
              <button onClick={removeBgImage}
                className="w-full py-2 text-xs font-bold text-red-400 border border-red-100 rounded-xl hover:bg-red-50 transition-all">
                🗑 Remove Background Image
              </button>
            </div>
          )}

          {/* ── Solid Color ── */}
          <div>
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">Quick Colors</p>
            <div className="grid grid-cols-6 gap-2">
              {["#FFFEF5","#FFF9F0","#FFF0F0","#F0F4FF","#F0FFF4","#FDF4FF",
                "#1a0a0c","#2C2C2C","#722F37","#D4AF37","#8B3A62","#1a3a5c",
                "#FFDEE9","#FFE8CC","#FFFACD","#D4EDDA","#CCE5FF","#E2CCF0",
              ].map(c => (
                <button key={c} onClick={() => applyBgColor(c)} title={c}
                  className={`w-full aspect-square rounded-lg border-2 transition-all hover:scale-110 ${bgColor === c ? "border-[#722F37] scale-110 shadow-md" : "border-transparent"}`}
                  style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>

          {/* ── Gradient Presets ── */}
          <div>
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">Gradient Presets</p>
            <div className="grid grid-cols-4 gap-2">
              {[
                { name: "Gold Shimmer", from: "#FFFDE7", to: "#D4AF37" },
                { name: "Rose Blush",   from: "#FCE4EC", to: "#E91E63" },
                { name: "Royal Night",  from: "#1a0a0c", to: "#722F37" },
                { name: "Forest",       from: "#F1F8E9", to: "#2E7D32" },
                { name: "Ocean",        from: "#E3F2FD", to: "#0D47A1" },
                { name: "Lavender",     from: "#F3E5F5", to: "#6A1B9A" },
                { name: "Peach",        from: "#FFF3E0", to: "#E65100" },
                { name: "Midnight",     from: "#0d1b2a", to: "#162340" },
              ].map(g => (
                <button key={g.name} title={g.name}
                  onClick={() => applyGradientBg([{offset:0,color:g.from},{offset:1,color:g.to}])}
                  className="aspect-square rounded-xl border-2 border-transparent hover:border-[#722F37]/50 hover:scale-110 transition-all shadow-sm"
                  style={{ background: `linear-gradient(to bottom, ${g.from}, ${g.to})` }} />
              ))}
            </div>
          </div>

          {/* ── Custom Color ── */}
          <div>
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">Custom Color</p>
            <div className="flex items-center gap-3">
              <input type="color" value={bgColor} onChange={e => applyBgColor(e.target.value)}
                className="w-12 h-12 rounded-xl cursor-pointer border border-zinc-200 p-0.5" />
              <div>
                <p className="text-sm font-bold text-zinc-700">{bgColor.toUpperCase()}</p>
                <p className="text-xs text-zinc-400">Click to pick any color</p>
              </div>
            </div>
          </div>

          {/* ── Upload New Background Image (when none exists) ── */}
          {!bgObj && (
            <div className="border-t border-zinc-100 pt-4">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">Background Image</p>
              <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-zinc-200 rounded-xl cursor-pointer hover:border-[#722F37]/40 hover:bg-[#722F37]/3 transition-all">
                <FileImage className="w-6 h-6 text-zinc-300 mb-1.5" />
                <span className="text-xs text-zinc-400 font-medium">Upload background image</span>
                <span className="text-[10px] text-zinc-300 mt-0.5">JPG, PNG — fills canvas</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleBgImageUpload} />
              </label>
            </div>
          )}
        </div>
        );
      }
    }
  };

  /* ═══════════════════════════════════════════════════════
     RENDER
  ═══════════════════════════════════════════════════════ */
  /* ═══════════════════════════════════════════════════════
     RENDER — Canva-style layout
  ═══════════════════════════════════════════════════════ */
  return (
    <>
    <div className="h-[100dvh] bg-white text-zinc-800 flex flex-col overflow-hidden font-sans select-none">

      {/* ── Upload success toast ── */}
      {uploadDone && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-sm font-bold animate-slide-in">
          <Check className="w-5 h-5" /> Template uploaded to Firestore!
        </div>
      )}

      {/* ── Validation banner ── */}
      {validationResult && !validationResult.passed && !validationRejected && (
        <div className="fixed top-4 right-4 z-[60] max-w-sm w-[calc(100%-2rem)] bg-amber-50 border border-amber-200 rounded-2xl shadow-xl p-4 animate-slide-in">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-amber-800">Template Import Notes</p>
              <ul className="mt-1.5 space-y-1">
                {validationResult.errors.slice(0, 3).map((err, i) => (
                  <li key={i} className="text-xs text-amber-700 flex items-start gap-1.5">
                    <span className="text-rose-500 mt-0.5">●</span>
                    <span>{err}</span>
                  </li>
                ))}
                {validationResult.warnings.slice(0, 3).map((warn, i) => (
                  <li key={i} className="text-xs text-amber-600 flex items-start gap-1.5">
                    <span className="text-amber-400 mt-0.5">●</span>
                    <span>{warn}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => setValidationRejected(true)}
                className="mt-2 text-xs font-bold text-amber-700 hover:text-amber-800 underline"
              >
                Dismiss
              </button>
            </div>
            <button onClick={() => setValidationRejected(true)} className="p-1 hover:bg-amber-100 rounded-lg flex-shrink-0">
              <X className="w-4 h-4 text-amber-400" />
            </button>
          </div>
        </div>
      )}

      {/* ── Overlays ── */}
      {isSaving && <SaveOverlay step={saveStep} progress={saveProgress} />}
      {shareCenter && (
        <ShareCenter
          publicUrl={shareCenter.publicUrl}
          invitationId={shareCenter.invitationId}
          previewDataUrl={shareCenter.previewDataUrl}
          onClose={() => setShareCenter(null)}
        />
      )}
      {saveError && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-rose-600 text-white px-5 py-4 rounded-2xl shadow-xl flex items-start gap-3 max-w-md w-[calc(100%-2rem)]">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold text-sm">Save Failed</p>
            <p className="text-xs mt-0.5 text-rose-100">{saveError}</p>
          </div>
          <button onClick={() => setSaveError(null)} className="p-1 hover:bg-rose-500 rounded-lg"><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* ── TOP BAR (Canva-style) ── */}
      <header className="h-14 border-b border-zinc-100 bg-white flex items-center px-3 gap-1.5 z-30 flex-shrink-0 shadow-sm">
        <Link href={adminMode ? "/admin/templates" : "/templates"}
          className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-500 hover:text-zinc-800 transition-colors flex-shrink-0">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex items-center gap-2 min-w-0">
          <Link href="/" className="flex-shrink-0">
            <img src="/logo.png" alt="Wish Me Invites" className="h-10 w-auto object-contain" />
          </Link>
          {isPremiumTemplate && (
            <span className="ml-1 px-2 py-0.5 bg-gradient-to-r from-amber-400 to-amber-500 text-white shadow-sm text-[10px] font-extrabold rounded-full uppercase tracking-wide flex-shrink-0">Premium</span>
          )}
          {adminMode && (
            <span className="ml-1 px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-extrabold rounded-full uppercase tracking-wide flex-shrink-0">Admin</span>
          )}
        </div>

        <div className="flex-1" />
        <button onClick={triggerUndo} title="Undo (Ctrl+Z)" className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-500 hover:text-zinc-800 transition-colors">
          <Undo className="w-4 h-4" />
        </button>
        <button onClick={triggerRedo} title="Redo (Ctrl+Y)" className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-500 hover:text-zinc-800 transition-colors">
          <Redo className="w-4 h-4" />
        </button>
        <div className="h-5 w-px bg-zinc-200 mx-1 hidden md:block" />
        <div className="relative hidden sm:block">
          <button onClick={() => {
            if (isPremiumTemplate && !premiumUnlocked && exportMode !== "free" && !forceWatermarkParam) {
              handleDownload("jpg");
            } else {
              setShowDownloadMenu(m => !m);
            }
          }} disabled={isDownloading}
            className="flex items-center gap-2 px-4 py-2 border-2 border-zinc-200 hover:border-[#722F37]/50 hover:text-[#722F37] text-sm font-bold text-zinc-700 rounded-xl transition-all disabled:opacity-60 shadow-sm">
            {isDownloading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
            <span className="hidden md:inline">{isDownloading ? "Exporting…" : "Download"}</span>
          </button>
          {showDownloadMenu && (
            <div className="absolute right-0 top-10 bg-white border border-zinc-100 rounded-xl shadow-xl z-50 overflow-hidden w-48">
              <p className="px-4 pt-3 pb-1 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Export</p>
              {([
                { fmt: "jpg" as const, label: "JPEG Image",  sub: "Best for sharing", icon: "🖼️" },
                { fmt: "png" as const, label: "PNG Image",   sub: "Transparent bg",   icon: "📸" },
                { fmt: "pdf" as const, label: "PDF Print",   sub: "For print / A4",   icon: "📄" },
              ] as { fmt: "jpg"|"png"|"pdf"; label: string; sub: string; icon: string }[]).map(({ fmt, label, sub, icon }) => (
                <button key={fmt} onClick={() => handleDownload(fmt)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-zinc-50 transition-colors text-left">
                  <span className="text-base">{icon}</span>
                  <div><p className="text-xs font-bold text-zinc-700">{label}</p><p className="text-[10px] text-zinc-400">{sub}</p></div>
                </button>
              ))}
              {adminMode && (
                <button onClick={handleSaveAsJSON}
                  className="w-full flex items-center gap-3 px-4 py-3 border-t border-zinc-100 hover:bg-zinc-50 transition-colors text-left">
                  <span className="text-base">⚙️</span>
                  <div>
                    <p className="text-xs font-bold text-emerald-700">Fabric.js JSON</p>
                    <p className="text-[10px] text-zinc-400">Export Canvas Structure</p>
                  </div>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Upload dialog — admin only */}
        {showUploadDialog && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-7">
              <h3 className="text-lg font-extrabold text-[#722F37] mb-1">
                {templateId && templateId.length >= 20 && !templateId.includes("-") ? "Save Changes" : "Upload Template"}
              </h3>
              <p className="text-xs text-zinc-400 mb-5">Save this design as a new template in Firestore</p>
              <div className="flex flex-col gap-4">
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">Template Name</label>
                  <input value={uploadName} onChange={e => setUploadName(e.target.value)}
                    placeholder={template?.name || "Enter template name"}
                    className="w-full border border-zinc-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#722F37]/50" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">Category</label>
                  <select value={uploadCategory} onChange={e => setUploadCategory(e.target.value)}
                    className="w-full border border-zinc-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#722F37]/50 bg-white">
                    {["Wedding","Reception","Engagement","Christian Wedding","Tamil Wedding","Muslim Wedding","Save The Date","Modern","Traditional"].map(c =>
                      <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1.5">Tags (comma separated)</label>
                  <input value={uploadTags} onChange={e => setUploadTags(e.target.value)}
                    placeholder="gold, floral, elegant"
                    className="w-full border border-zinc-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#722F37]/50" />
                </div>
                {uploadError && <p className="text-xs text-red-500 font-medium">{uploadError}</p>}
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setShowUploadDialog(false)}
                  className="flex-1 py-2.5 border border-zinc-200 rounded-xl text-sm font-bold text-zinc-600 hover:bg-zinc-50">Cancel</button>
                <button onClick={handleUploadTemplate} disabled={isUploading}
                  className="flex-1 py-2.5 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl text-sm font-bold disabled:opacity-60 flex items-center justify-center gap-2">
                  {isUploading ? <><Loader2 className="w-4 h-4 animate-spin" />Saving.</> : (templateId && templateId.length >= 20 && !templateId.includes("-") ? "Save Changes" : "Upload Template")}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Safe-area toggle */}
        <button
          onClick={() => setShowSafeArea(v => !v)}
          title={showSafeArea ? "Hide safe area" : "Show safe area"}
          className={`hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
            showSafeArea
              ? "bg-amber-50 border-amber-300 text-amber-700"
              : "border-zinc-200 text-zinc-400 hover:text-zinc-600 hover:border-zinc-300"
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          Safe Area
        </button>

        {adminMode ? (
          /* Admin: Upload button */
          <button onClick={() => { setUploadName(template?.name || ""); setShowUploadDialog(true); }}
            className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 text-white text-sm font-bold rounded-xl flex items-center gap-2 transition-all ml-2 shadow-md">
            <FilePlus className="w-5 h-5" />{templateId && templateId.length >= 20 && !templateId.includes("-") ? "Save Changes" : "Upload Template"}
          </button>
        ) : (
          /* User: Share button */
          <div className="flex items-center gap-2">
            <button onClick={() => handleSaveAndShare()} disabled={isSaving}
              className="px-5 py-2 bg-gradient-to-r from-[#722F37] to-[#B76E79] hover:from-[#5a2429] hover:to-[#9e5a65] text-white text-sm font-bold rounded-xl flex items-center gap-2 transition-all disabled:opacity-70 ml-0 shadow-md">
              {isSaving ? <><Loader2 className="w-5 h-5 animate-spin" />Saving…</> : <><Share2 className="w-5 h-5" />Share</>}
            </button>
          </div>
        )}
      </header>


      {/* ── FLOATING CONTEXTUAL TOOLBAR — mobile only ── */}
      {selectedObject && (
        <div className="md:hidden absolute top-[52px] left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 bg-white rounded-2xl shadow-xl border border-zinc-100 px-3 py-2 max-w-[95vw] overflow-x-auto flex-shrink-0 pointer-events-auto" style={{position:'fixed'}}>
          {/* Delete */}
          <button onClick={() => { if (!fabricCanvasRef.current || (selectedObject as any).name === "background") return; fabricCanvasRef.current.remove(selectedObject); fabricCanvasRef.current.discardActiveObject(); fabricCanvasRef.current.renderAll(); saveStateToHistory(); }}
            className="p-2 hover:bg-red-50 text-red-400 hover:text-red-500 rounded-xl transition-colors flex-shrink-0" title="Delete">
            <Trash2 className="w-4 h-4" />
          </button>
          {/* Duplicate */}
          <button onClick={handleDuplicate} className="p-2 hover:bg-zinc-100 rounded-xl transition-colors flex-shrink-0" title="Duplicate">
            <Copy className="w-4 h-4 text-zinc-500" />
          </button>
          {/* Lock/Unlock */}
          <button onClick={handleLockToggle} className="p-2 hover:bg-zinc-100 rounded-xl transition-colors flex-shrink-0"
            title={(selectedObject as any).lockMovementX ? "Unlock" : "Lock"}>
            {(selectedObject as any).lockMovementX
              ? <Lock   className="w-4 h-4 text-amber-500" />
              : <Unlock className="w-4 h-4 text-zinc-400" />}
          </button>
          <div className="w-px h-6 bg-zinc-200 flex-shrink-0 mx-0.5" />
          {selectedObjectType === "textbox" && (
            <>
              <select onChange={e => updateSelectedProperty("fontFamily", e.target.value)}
                value={(selectedObject as fabric.Textbox).fontFamily || ""}
                className="h-8 pl-2 pr-1 border border-zinc-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#722F37]/50 max-w-[120px] flex-shrink-0">
                {FONTS.map(f => <option key={f.family} value={f.family}>{f.family}</option>)}
              </select>
              <input type="number" min={6} max={200}
                value={Math.round((selectedObject as fabric.Textbox).fontSize || 24)}
                onChange={e => updateSelectedProperty("fontSize", parseInt(e.target.value) || 24)}
                className="w-12 h-8 border border-zinc-200 rounded-lg text-sm text-center focus:outline-none flex-shrink-0" />
              <button onClick={() => updateSelectedProperty("fontWeight", (selectedObject as fabric.Textbox).fontWeight === "bold" ? "normal" : "bold")}
                className={`w-8 h-8 rounded-lg text-sm font-extrabold flex items-center justify-center transition-all flex-shrink-0 ${(selectedObject as fabric.Textbox).fontWeight === "bold" ? "bg-zinc-800 text-white" : "hover:bg-zinc-100 text-zinc-600"}`}>B</button>
              <button onClick={() => updateSelectedProperty("fontStyle", (selectedObject as fabric.Textbox).fontStyle === "italic" ? "normal" : "italic")}
                className={`w-8 h-8 rounded-lg text-sm italic font-bold flex items-center justify-center transition-all flex-shrink-0 ${(selectedObject as fabric.Textbox).fontStyle === "italic" ? "bg-zinc-800 text-white" : "hover:bg-zinc-100 text-zinc-600"}`}>I</button>
            </>
          )}
          <div className="flex items-center gap-1 flex-shrink-0">
            <Eye className="w-4 h-4 text-zinc-400" />
            <input type="range" min={0} max={100} step={5}
              value={Math.round((selectedObject.opacity ?? 1) * 100)}
              onChange={e => { selectedObject.set("opacity", parseInt(e.target.value) / 100); fabricCanvasRef.current?.renderAll(); saveStateToHistory(); }}
              className="w-16 accent-[#722F37]" />
          </div>
        </div>
      )}

      {/* ── EDITOR BODY ── */}
      <div className="flex-1 flex overflow-hidden relative">

        {/* Left icon bar — 80px wide, large icons */}
        <div className="hidden md:flex w-20 bg-white border-r border-zinc-100 flex-col items-center py-4 gap-1.5 flex-shrink-0 z-10 shadow-sm">
          {SIDEBAR_TABS.map(tab => (
            <button key={tab.id}
              onClick={() => {
                if (activeTab === tab.id) setSidebarOpen(o => !o);
                else { setActiveTab(tab.id); setSidebarOpen(true); }
              }}
              title={tab.label}
              className={`w-16 h-[60px] flex flex-col items-center justify-center rounded-2xl gap-1.5 transition-all [&>svg]:w-6 [&>svg]:h-6 ${
                activeTab === tab.id && sidebarOpen
                  ? "bg-[#722F37]/10 text-[#722F37]"
                  : "text-zinc-400 hover:bg-zinc-50 hover:text-zinc-700"
              }`}>
              {tab.icon}
              <span className="text-[9px] font-bold uppercase tracking-wide leading-none">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Left panel — permanent on desktop with resize handle */}
        {sidebarOpen && (
          <div
            className="absolute left-0 md:static md:left-auto top-0 h-full bg-white border-r border-zinc-100 shadow-2xl md:shadow-sm z-20 md:z-auto flex flex-col flex-shrink-0 relative"
            style={{ width: leftPanelWidth }}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 flex-shrink-0">
              <span className="text-base font-extrabold text-zinc-800">
                {SIDEBAR_TABS.find(t => t.id === activeTab)?.label}
              </span>
              <button onClick={() => setSidebarOpen(false)} className="p-2 hover:bg-zinc-100 rounded-xl transition-colors">
                <X className="w-5 h-5 text-zinc-500" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {renderSidebarContent(activeTab)}
            </div>
            {/* Left panel resize handle */}
            <div
              className="hidden md:flex absolute right-0 top-0 bottom-0 w-2 cursor-col-resize items-center justify-center group z-30"
              onMouseDown={(e) => {
                e.preventDefault();
                const startX = e.clientX, startW = leftPanelWidth;
                const onMove = (ev: MouseEvent) => setLeftPanelWidth(Math.max(200, Math.min(500, startW + ev.clientX - startX)));
                const onUp   = () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); };
                window.addEventListener("mousemove", onMove);
                window.addEventListener("mouseup",   onUp);
              }}>
              <div className="w-1 h-16 bg-zinc-500 group-hover:bg-[#722F37] rounded-full transition-colors" />
            </div>
          </div>
        )}

        {/* Canvas workspace — flex-1, scrollable */}
        <div
          className="flex-1 overflow-auto relative pb-14 md:pb-0"
          ref={containerRef}
          style={{
            background: "#EBEBEB",
            backgroundImage: "radial-gradient(circle, #d0d0d0 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
          onClick={e => {
            if (e.target === e.currentTarget) {
              fabricCanvasRef.current?.discardActiveObject();
              fabricCanvasRef.current?.renderAll();
            }
          }}
          /* ── Mobile pinch-to-zoom ── */
          onTouchStart={e => {
            if (e.touches.length === 2) {
              const dx = e.touches[0].clientX - e.touches[1].clientX;
              const dy = e.touches[0].clientY - e.touches[1].clientY;
              (containerRef.current as any).__pinchDist = Math.hypot(dx, dy);
              (containerRef.current as any).__pinchZoom = zoom;
            }
          }}
          onTouchMove={e => {
            if (e.touches.length === 2) {
              const dx = e.touches[0].clientX - e.touches[1].clientX;
              const dy = e.touches[0].clientY - e.touches[1].clientY;
              const newDist = Math.hypot(dx, dy);
              const startDist = (containerRef.current as any).__pinchDist ?? newDist;
              const startZoom = (containerRef.current as any).__pinchZoom ?? zoom;
              const next = Math.max(25, Math.min(300, Math.round(startZoom * newDist / startDist)));
              if (next !== zoom) setZoom(next);
            }
          }}
        >
          {/* Scroll-aware centering: padTop centers at 100%, shrinks to 24px when zoomed so top is always reachable */}

          <div
            className="flex justify-center items-start"
            style={{
              minHeight: "100%",
              minWidth: "100%",
              paddingTop: Math.max(24, (containerRef.current
                ? (containerRef.current.clientHeight - canvasDimensions.height * (zoom / 100)) / 2
                : 24)),
              paddingBottom: 32,
              paddingLeft: 16,
              paddingRight: 16,
              boxSizing: "border-box" as const,
            }}
          >
            {/* Outer div: layout wrapper at DISPLAY size (CSS scaled) — relative for guide overlay */}
            <div style={{
              width:      canvasDimensions.width  * (zoom / 100),
              height:     canvasDimensions.height * (zoom / 100),
              flexShrink: 0,
              overflow:   "visible",
              position:   "relative",
            }}>
              {/* Inner div: NATIVE canvas size, CSS-scaled to display size.
                  Canvas renders at 1080×1920 → crisp, sharp, identical to download. */}
              <div
                style={{
                  width:           nativeW,
                  height:          nativeH,
                  transform:       `scale(${editorScale * zoom / 100})`,
                  transformOrigin: "top left",
                  position:        "absolute",
                  top: 0, left: 0,
                  boxShadow: "0 8px 40px rgba(0,0,0,0.20), 0 2px 8px rgba(0,0,0,0.08)",
                  borderRadius: 2,
                  overflow: "hidden",
                }}
              >
                <canvas ref={canvasRef} />
                {/* Loading overlay — shown while Supabase template is fetching */}
                {templateLoading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 backdrop-blur-sm z-50 gap-4">
                    <div className="w-12 h-12 rounded-full border-4 border-[#722F37]/20 border-t-[#722F37] animate-spin" />
                    <p className="text-sm font-bold text-[#722F37]">Loading template…</p>
                    <p className="text-xs text-zinc-400">Fetching design from storage</p>
                  </div>
                )}
                {/* ── PREMIUM WATERMARK PREVIEW OVERLAY ──
                    Shown while editing a premium template that hasn’t been purchased.
                    pointer-events:none so user can still fully edit the canvas beneath.
                    CSS SVG background = Shutterstock-style repeating diagonal grid. */}
                {isPremiumTemplate && !premiumUnlocked && (
                  <div
                    className="absolute inset-0 z-20 pointer-events-none"
                    style={{
                      backgroundImage: buildWatermarkCSSBackground(),
                      backgroundRepeat: "repeat",
                      backgroundSize: "400px 260px",
                    }}
                  />
                )}
              </div>
            {/* ── GUIDE OVERLAY CANVAS ── */}
            {/* Sits on top of the canvas wrapper, pointer-events:none so it never intercepts clicks */}
            <canvas
              ref={guideCanvasRef}
              width={canvasDimensions.width  * (zoom / 100)}
              height={canvasDimensions.height * (zoom / 100)}
              style={{
                position:      "absolute",
                top:           0,
                left:          0,
                width:         canvasDimensions.width  * (zoom / 100),
                height:        canvasDimensions.height * (zoom / 100),
                pointerEvents: "none",
                zIndex:        10,
              }}
            />

            {/* ── DIMENSION TOOLTIP (W × H while resizing) ── */}
            {dimTooltip && (
              <div
                style={{
                  position: "absolute",
                  left:     dimTooltip.x,
                  top:      Math.max(0, dimTooltip.y - 36),
                  transform: "translateX(-50%)",
                  pointerEvents: "none",
                  zIndex: 20,
                }}
                className="bg-[#111] text-white text-[11px] font-mono font-bold px-2.5 py-1.5 rounded-lg shadow-xl whitespace-nowrap"
              >
                W: {dimTooltip.w} &nbsp; H: {dimTooltip.h}
              </div>
            )}

            {/* ── POSITION TOOLTIP (X / Y while dragging) ── */}
            {posTooltip && (
              <div
                style={{
                  position: "absolute",
                  left:     posTooltip.x,
                  top:      Math.max(0, posTooltip.y - 36),
                  transform: "translateX(-50%)",
                  pointerEvents: "none",
                  zIndex: 20,
                }}
                className="bg-[#111] text-white text-[11px] font-mono font-bold px-2.5 py-1.5 rounded-lg shadow-xl whitespace-nowrap"
              >
                X: {posTooltip.ox} &nbsp; Y: {posTooltip.oy}
              </div>
            )}

            {/* ── ROTATION TOOLTIP ── */}
            {rotTooltip && (
              <div
                style={{
                  position: "absolute",
                  left:     rotTooltip.x,
                  top:      Math.max(0, rotTooltip.y - 36),
                  transform: "translateX(-50%)",
                  pointerEvents: "none",
                  zIndex: 20,
                }}
                className="bg-[#722F37] text-white text-[11px] font-mono font-bold px-2.5 py-1.5 rounded-lg shadow-xl whitespace-nowrap"
              >
                {rotTooltip.angle}°
              </div>
            )}
          </div>
        </div>{/* end centering wrapper */}

          {/* Hint when nothing selected */}
          {!selectedObject && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 pointer-events-none">
              <div className="flex items-center gap-2 bg-white/80 backdrop-blur-md rounded-full px-4 py-2 shadow-lg border border-zinc-100 text-xs text-zinc-400 font-medium">
                <Type className="w-3.5 h-3.5" />
                Click to select · Double-click text to edit
              </div>
            </div>
          )}
        </div>{/* end canvas workspace */}

        {/* Right Properties Panel (desktop) — resizable */}
        <div
          className="hidden md:flex bg-white border-l border-zinc-100 flex-col flex-shrink-0 overflow-hidden relative"
          style={{ width: rightPanelWidth }}>
          {/* Right panel resize handle on LEFT edge */}
          <div
            className="absolute left-0 top-0 bottom-0 w-2 cursor-col-resize flex items-center justify-center group z-30"
            onMouseDown={(e) => {
              e.preventDefault();
              const startX = e.clientX, startW = rightPanelWidth;
              const onMove = (ev: MouseEvent) => setRightPanelWidth(Math.max(180, Math.min(480, startW - (ev.clientX - startX))));
              const onUp   = () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); };
              window.addEventListener("mousemove", onMove);
              window.addEventListener("mouseup",   onUp);
            }}>
            <div className="w-1 h-16 bg-zinc-500 group-hover:bg-[#722F37] rounded-full transition-colors" />
          </div>
          {selectedObject ? (
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="px-4 py-3.5 border-b border-zinc-100 flex items-center justify-between flex-shrink-0">
                <span className="text-sm font-extrabold text-zinc-800">
                  {selectedObjectType === "textbox" ? "✏️ Text" : selectedObjectType === "image" ? "🖼️ Image" : "⚙️ Object"} Properties
                </span>
                <button
                  onClick={() => { if (!fabricCanvasRef.current || (selectedObject as any).name === "background") return; fabricCanvasRef.current.remove(selectedObject); fabricCanvasRef.current.discardActiveObject(); fabricCanvasRef.current.renderAll(); saveStateToHistory(); }}
                  className="p-1.5 hover:bg-red-50 text-red-400 hover:text-red-500 rounded-lg transition-colors" title="Delete">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">

                {/* ── TEXT PROPERTIES ── */}
                {selectedObjectType === "textbox" && (
                  <>
                    {/* Font Family — visual picker */}
                    <div className="relative">
                      <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Font</label>
                      <button
                        onClick={() => setFontPickerOpen(o => !o)}
                        className="w-full h-10 px-3 border border-zinc-200 rounded-xl bg-white hover:border-[#722F37]/40 transition-colors flex items-center justify-between gap-2"
                        style={{ fontFamily: (selectedObject as fabric.Textbox).fontFamily || "inherit" }}>
                        <span className="text-sm truncate">
                          {(selectedObject as fabric.Textbox).fontFamily || "Select font"}
                        </span>
                        <ChevronDown className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
                      </button>
                      {fontPickerOpen && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-zinc-200 rounded-xl shadow-xl z-50 max-h-56 overflow-y-auto">
                          {FONTS.map(f => (
                            <button
                              key={f.family}
                              onClick={() => { updateSelectedProperty("fontFamily", f.family); setFontPickerOpen(false); }}
                              style={{ fontFamily: f.family }}
                              className={`w-full px-3 py-2.5 text-left text-sm hover:bg-zinc-50 transition-colors ${
                                (selectedObject as fabric.Textbox).fontFamily === f.family
                                  ? "bg-[#722F37]/5 text-[#722F37]" : "text-zinc-700"
                              }`}>
                              {f.family}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Font Size */}
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Size</label>
                      <div className="flex items-center gap-2">
                        <input type="range" min={6} max={200} step={1}
                          value={Math.round((selectedObject as fabric.Textbox).fontSize || 24)}
                          onChange={e => updateSelectedProperty("fontSize", parseInt(e.target.value))}
                          className="flex-1 accent-[#722F37]" />
                        <input type="number" min={6} max={200}
                          value={Math.round((selectedObject as fabric.Textbox).fontSize || 24)}
                          onChange={e => updateSelectedProperty("fontSize", parseInt(e.target.value) || 24)}
                          className="w-14 h-8 border border-zinc-200 rounded-lg text-sm text-center focus:outline-none focus:border-[#722F37]/50" />
                      </div>
                    </div>

                    {/* Style buttons */}
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Style</label>
                      <div className="flex gap-2">
                        <button onClick={() => updateSelectedProperty("fontWeight", (selectedObject as fabric.Textbox).fontWeight === "bold" ? "normal" : "bold")}
                          className={`flex-1 h-9 rounded-xl text-sm font-extrabold transition-all border ${
                            (selectedObject as fabric.Textbox).fontWeight === "bold"
                              ? "bg-zinc-800 text-white border-zinc-800" : "bg-white text-zinc-600 border-zinc-200 hover:border-zinc-300"}`}>B</button>
                        <button onClick={() => updateSelectedProperty("fontStyle", (selectedObject as fabric.Textbox).fontStyle === "italic" ? "normal" : "italic")}
                          className={`flex-1 h-9 rounded-xl text-sm italic font-bold transition-all border ${
                            (selectedObject as fabric.Textbox).fontStyle === "italic"
                              ? "bg-zinc-800 text-white border-zinc-800" : "bg-white text-zinc-600 border-zinc-200 hover:border-zinc-300"}`}>I</button>
                        <button onClick={() => { (selectedObject as fabric.Textbox).set("underline", !(selectedObject as fabric.Textbox).underline); fabricCanvasRef.current?.renderAll(); saveStateToHistory(); }}
                          className={`flex-1 h-9 rounded-xl text-sm underline font-bold transition-all border ${
                            (selectedObject as fabric.Textbox).underline
                              ? "bg-zinc-800 text-white border-zinc-800" : "bg-white text-zinc-600 border-zinc-200 hover:border-zinc-300"}`}>U</button>
                      </div>
                    </div>

                    {/* Color */}
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Text Color</label>
                      <div className="flex items-center gap-2">
                        <label className="relative cursor-pointer">
                          <div className="w-9 h-9 rounded-xl border-2 border-zinc-200 p-1 hover:border-zinc-300 transition-colors">
                            <div className="w-full h-full rounded-lg" style={{ backgroundColor: (selectedObject as fabric.Textbox).fill as string || "#000" }} />
                          </div>
                          <input type="color" className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                            value={((selectedObject as fabric.Textbox).fill as string)?.startsWith("#") ? (selectedObject as fabric.Textbox).fill as string : "#000000"}
                            onChange={e => updateSelectedProperty("fill", e.target.value)} />
                        </label>
                        <input type="text"
                          value={((selectedObject as fabric.Textbox).fill as string) || "#000000"}
                          onChange={e => { if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) updateSelectedProperty("fill", e.target.value); }}
                          className="flex-1 h-9 px-3 border border-zinc-200 rounded-xl text-sm font-mono focus:outline-none focus:border-[#722F37]/50" />
                      </div>
                    </div>

                    {/* Alignment */}
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Alignment</label>
                      <div className="flex gap-2">
                        {(["left","center","right"] as const).map(align => (
                          <button key={align} onClick={() => updateSelectedProperty("textAlign", align)}
                            className={`flex-1 h-9 rounded-xl flex items-center justify-center transition-all border ${
                              (selectedObject as fabric.Textbox).textAlign === align
                                ? "bg-zinc-800 text-white border-zinc-800" : "bg-white text-zinc-500 border-zinc-200 hover:border-zinc-300"}`}>
                            {align === "left"   && <AlignLeft   className="w-4 h-4" />}
                            {align === "center" && <AlignCenter className="w-4 h-4" />}
                            {align === "right"  && <AlignRight  className="w-4 h-4" />}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Line height */}
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Line Height</label>
                      <div className="flex items-center gap-2">
                        <input type="range" min={0.8} max={3} step={0.1}
                          value={(selectedObject as fabric.Textbox).lineHeight || 1.3}
                          onChange={e => updateSelectedProperty("lineHeight", parseFloat(e.target.value))}
                          className="flex-1 accent-[#722F37]" />
                        <span className="text-xs text-zinc-500 w-8 tabular-nums text-right">{((selectedObject as fabric.Textbox).lineHeight || 1.3).toFixed(1)}</span>
                      </div>
                    </div>

                    {/* Letter spacing */}
                    <div>
                      <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Letter Spacing</label>
                      <div className="flex items-center gap-2">
                        <input type="range" min={-100} max={800} step={10}
                          value={(selectedObject as fabric.Textbox).charSpacing || 0}
                          onChange={e => updateSelectedProperty("charSpacing", parseInt(e.target.value))}
                          className="flex-1 accent-[#722F37]" />
                        <span className="text-xs text-zinc-500 w-8 tabular-nums text-right">{(selectedObject as fabric.Textbox).charSpacing || 0}</span>
                      </div>
                    </div>

                    <div className="border-t border-zinc-100" />
                  </>
                )}

                {/* ── OPACITY (all objects) ── */}
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Opacity</label>
                  <div className="flex items-center gap-2">
                    <input type="range" min={0} max={100} step={5}
                      value={Math.round((selectedObject.opacity ?? 1) * 100)}
                      onChange={e => {
                        selectedObject.set("opacity", parseInt(e.target.value) / 100);
                        fabricCanvasRef.current?.renderAll();
                        saveStateToHistory();
                        // ✅ Force re-render so the thumb and % label update
                        triggerPropRender();
                      }}
                      className="flex-1 accent-[#722F37]" />
                    <span className="text-xs text-zinc-500 w-9 tabular-nums text-right">{Math.round((selectedObject.opacity ?? 1) * 100)}%</span>
                  </div>
                </div>

                {/* ── POSITION (read-only info) ── */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">X</label>
                    <div className="h-8 px-2.5 bg-zinc-50 border border-zinc-200 rounded-lg text-xs text-zinc-500 flex items-center tabular-nums">{Math.round(selectedObject.left ?? 0)}px</div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Y</label>
                    <div className="h-8 px-2.5 bg-zinc-50 border border-zinc-200 rounded-lg text-xs text-zinc-500 flex items-center tabular-nums">{Math.round(selectedObject.top ?? 0)}px</div>
                  </div>
                </div>

                {/* ── FLIP ── */}
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Flip</label>
                  <div className="flex gap-2">
                    <button onClick={handleFlipH}
                      className="flex-1 h-9 flex items-center justify-center gap-1.5 border border-zinc-200 rounded-xl text-xs font-semibold text-zinc-600 hover:border-[#722F37]/40 hover:text-[#722F37] hover:bg-rose-50 transition-all">
                      <FlipHorizontal className="w-3.5 h-3.5" /> Horizontal
                    </button>
                    <button onClick={handleFlipV}
                      className="flex-1 h-9 flex items-center justify-center gap-1.5 border border-zinc-200 rounded-xl text-xs font-semibold text-zinc-600 hover:border-[#722F37]/40 hover:text-[#722F37] hover:bg-rose-50 transition-all">
                      <FlipVertical className="w-3.5 h-3.5" /> Vertical
                    </button>
                  </div>
                </div>

                {/* ── LAYER CONTROLS ── */}
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Layer Order</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    <button onClick={() => { fabricCanvasRef.current?.bringObjectToFront(selectedObject); fabricCanvasRef.current?.renderAll(); saveStateToHistory(); }}
                      title="Bring to Front"
                      className="h-9 flex items-center justify-center border border-zinc-200 rounded-xl text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50 transition-all">
                      <ChevronsUp className="w-4 h-4" />
                    </button>
                    <button onClick={handleBringForward}
                      title="Bring Forward"
                      className="h-9 flex items-center justify-center border border-zinc-200 rounded-xl text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50 transition-all">
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button onClick={handleSendBackward}
                      title="Send Backward"
                      className="h-9 flex items-center justify-center border border-zinc-200 rounded-xl text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50 transition-all">
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <button onClick={() => { fabricCanvasRef.current?.sendObjectToBack(selectedObject); fabricCanvasRef.current?.renderAll(); saveStateToHistory(); }}
                      title="Send to Back"
                      className="h-9 flex items-center justify-center border border-zinc-200 rounded-xl text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50 transition-all">
                      <ChevronsDown className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex gap-1 mt-1 text-[9px] text-zinc-400 font-medium">
                    <span className="flex-1 text-center">Front</span>
                    <span className="flex-1 text-center">Fwd</span>
                    <span className="flex-1 text-center">Bwd</span>
                    <span className="flex-1 text-center">Back</span>
                  </div>
                </div>

                {/* ── LOCK / UNLOCK ── */}
                <button
                  onClick={handleLockToggle}
                  className={`w-full h-10 rounded-xl text-sm font-bold flex items-center justify-center gap-2.5 border-2 transition-all ${
                    (selectedObject as any).lockMovementX
                      ? "bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100 shadow-amber-100 shadow-sm"
                      : "bg-white text-zinc-600 border-zinc-200 hover:border-[#722F37]/40 hover:text-[#722F37] hover:bg-rose-50"}`}>
                  {(selectedObject as any).lockMovementX
                    ? <><Lock className="w-4 h-4" /> Locked — Click to Unlock</>
                    : <><Unlock className="w-4 h-4" /> Lock Element</>}
                </button>

                {/* ── DUPLICATE ── */}
                <button
                  onClick={handleDuplicate}
                  className="w-full h-9 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 border border-zinc-200 text-zinc-600 hover:border-[#722F37]/40 hover:text-[#722F37] hover:bg-rose-50 transition-all">
                  <Copy className="w-4 h-4" /> Duplicate Element
                </button>

              </div>{/* end scrollable */}
            </div>
          ) : (
            /* No selection placeholder */
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 gap-3">
              <div className="w-14 h-14 bg-zinc-50 rounded-2xl flex items-center justify-center border border-zinc-100">
                <MousePointer2 className="w-6 h-6 text-zinc-300" />
              </div>
              <div>
                <p className="text-sm font-bold text-zinc-400">No element selected</p>
                <p className="text-xs text-zinc-300 mt-1">Click any element on the canvas to edit its properties</p>
              </div>
            </div>
          )}

          {/* Zoom controls at bottom of right panel */}
          <div className="border-t border-zinc-100 px-4 py-3 flex items-center justify-between flex-shrink-0">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Zoom</span>
            <div className="flex items-center gap-1 bg-zinc-50 rounded-xl border border-zinc-200 px-2 py-1">
              <button onClick={() => setZoom(Math.max(25, zoom - 10))} className="p-1 hover:bg-white rounded-lg transition-colors">
                <ZoomOut className="w-3.5 h-3.5 text-zinc-500" />
              </button>
              <button onClick={() => setZoom(100)} className="text-xs font-bold text-zinc-600 px-2 py-0.5 hover:bg-white rounded-lg min-w-[3.5rem] text-center transition-colors">
                {zoom}%
              </button>
              <button onClick={() => setZoom(Math.min(200, zoom + 10))} className="p-1 hover:bg-white rounded-lg transition-colors">
                <ZoomIn className="w-3.5 h-3.5 text-zinc-500" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile backdrop */}
        {sidebarOpen && (
          <div className="md:hidden absolute inset-0 bg-black/30 z-10" onClick={() => setSidebarOpen(false)} />
        )}
      </div>

      {/* ── MOBILE BOTTOM TOOLBAR ── */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/97 backdrop-blur-xl border-t border-zinc-200 pb-safe">
        {mobilePanelOpen && (
          <div className="border-b border-zinc-100 p-4 max-h-[55vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <span className="font-bold text-sm text-[#722F37] capitalize">{mobileActiveTab}</span>
              <button onClick={() => setMobilePanelOpen(false)} className="p-1.5 hover:bg-zinc-100 rounded-full">
                <X className="w-4 h-4 text-zinc-500" />
              </button>
            </div>
            {renderSidebarContent(mobileActiveTab)}
          </div>
        )}
        <div className="flex items-center justify-around px-2 py-2">
          {SIDEBAR_TABS.map(tab => (
            <button key={tab.id}
              onClick={() => {
                if (mobileActiveTab === tab.id && mobilePanelOpen) setMobilePanelOpen(false);
                else { setMobileActiveTab(tab.id); setMobilePanelOpen(true); }
              }}
              className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl text-[10px] font-bold transition-all [&>svg]:w-5 [&>svg]:h-5 ${
                mobileActiveTab === tab.id && mobilePanelOpen ? "bg-[#722F37]/10 text-[#722F37]" : "text-zinc-400"
              }`}>
              {tab.icon}{tab.label}
            </button>
          ))}
          <div className="w-px h-8 bg-zinc-200" />
          <button onClick={() => handleSaveAndShare()} disabled={isSaving}
            className="flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl text-[10px] font-bold bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white disabled:opacity-70 [&>svg]:w-5 [&>svg]:h-5">
            {isSaving ? <Loader2 className="animate-spin" /> : <Share2 />}
            {isSaving ? "Saving" : "Go Live"}
          </button>
        </div>
      </div>
    </div>

      

      {/* ── COMING SOON MODAL ── */}
      <PaymentComingSoonModal
        isOpen={showComingSoonModal}
        onClose={() => {
          setShowComingSoonModal(false);
          setPaymentPendingFormat(null);
        }}
        maintenanceMessage={paymentSettings?.maintenanceMessage}
      />

      {/* ── NEW 2-CARD PREMIUM MODAL ── */}
      <PremiumModal
        isOpen={showPaymentModal}
        onClose={() => {
          setShowPaymentModal(false);
          setPaymentPendingFormat(null);
        }}
        paymentGatewayEnabled={paymentSettings?.paymentGatewayEnabled ?? true}
        onComingSoon={() => {
          setShowPaymentModal(false);
          setShowComingSoonModal(true);
        }}
        onContinueFree={() => {
          setShowPaymentModal(false);
          if (paymentActionType === "download" && paymentPendingFormat) {
            handleDownload(paymentPendingFormat, true);
          } else if (paymentActionType === "share") {
            handleSaveAndShare(true);
          }
          setPaymentPendingFormat(null);
        }}
      />

    </>
  );
}
