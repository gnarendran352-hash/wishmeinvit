"use client";
import React, { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import * as fabric from "fabric";
import { createTemplate, getAllCategories } from "@/lib/api";
import type { FirestoreCategory } from "@/lib/adminTypes";
import {
  ArrowLeft, Loader2, Save, Type, ImageIcon, Palette,
  Square, Trash2, ChevronUp, ChevronDown, Bold, Italic,
  AlignLeft, AlignCenter, AlignRight, Plus, Check,
  Upload, Layers, Eye, EyeOff, Lock,
} from "lucide-react";

/* ── Constants ── */
const CW = 1500;
const CH = 2100;

const FONTS = [
  "Cinzel", "Great Vibes", "Cormorant Garamond", "Playfair Display",
  "Dancing Script", "Raleway", "Inter", "Montserrat", "Lato",
  "EB Garamond", "Libre Baskerville", "Josefin Sans",
];

const SMART_FIELDS = [
  { key: "heading",            label: "Heading / Title" },
  { key: "bride_name",         label: "Bride Name" },
  { key: "groom_name",         label: "Groom Name" },
  { key: "ampersand",          label: "Ampersand (&)" },
  { key: "wedding_date",       label: "Wedding Date" },
  { key: "day_time",           label: "Day & Time" },
  { key: "venue_name",         label: "Venue Name" },
  { key: "venue_address",      label: "Venue Address" },
  { key: "invitation_message", label: "Invitation Message" },
  { key: "parent_names",       label: "Parent Names" },
  { key: "rsvp_note",          label: "RSVP Note" },
  { key: "ornament_1",         label: "Ornament / Divider text" },
  { key: "custom",             label: "Custom (no Smart Field)" },
];

const PRESET_COLORS = [
  "#722F37","#D4AF37","#F5DEB3","#FDF6EC","#2C2C2C","#FFFFFF",
  "#5C3A1E","#7A5C3C","#B76E79","#8B4513","#1a0a0c","#C9A87C",
];

/* ── Helpers ── */
function loadGoogleFont(family: string) {
  const id = "gf-" + family.replace(/\s+/g, "-");
  if (document.getElementById(id)) return;
  const link = document.createElement("link");
  link.id   = id;
  link.rel  = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@400;700&display=swap`;
  document.head.appendChild(link);
}

async function compressToThumb(canvas: fabric.Canvas): Promise<string> {
  return canvas.toDataURL({ format: "jpeg", quality: 0.82, multiplier: 0.28 });
}

/* ══════════════════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════════════════ */
export default function TemplateCreatorPage() {
  const router = useRouter();
  const canvasElRef = useRef<HTMLCanvasElement>(null);
  const fabricRef   = useRef<fabric.Canvas | null>(null);
  const wrapRef     = useRef<HTMLDivElement>(null);

  /* Auth */
  const [uid,        setUid]        = useState("");
  const [authReady,  setAuthReady]  = useState(false);

  /* Meta */
  const [tplName,    setTplName]    = useState("My Template");
  const [category,   setCategory]   = useState("wedding");
  const [categories, setCategories] = useState<FirestoreCategory[]>([]);
  const [saving,     setSaving]     = useState(false);
  const [saved,      setSaved]      = useState(false);
  const [saveErr,    setSaveErr]    = useState("");

  /* Canvas state */
  const [bgColor,    setBgColor]    = useState("#FDF6EC");
  const [layers,     setLayers]     = useState<fabric.Object[]>([]);
  const [selObj,     setSelObj]     = useState<fabric.Object | null>(null);
  const [tab,        setTab]        = useState<"text"|"image"|"bg"|"shape"|"svg">("text");
  const [scale,      setScale]      = useState(1);

  /* Add-text form */
  const [newText,     setNewText]     = useState("Wedding Invitation");
  const [newField,    setNewField]    = useState("heading");
  const [newFont,     setNewFont]     = useState("Cinzel");
  const [newSize,     setNewSize]     = useState(60);
  const [newColor,    setNewColor]    = useState("#722F37");
  const [newAlign,    setNewAlign]    = useState<"left"|"center"|"right">("center");
  const [newBold,     setNewBold]     = useState(false);
  const [newItalic,   setNewItalic]   = useState(false);

  /* ── Auth guard ── */
  useEffect(() => {
    let cancelled = false;
    async function check() {
      try {
        const res = await fetch("/api/auth/login", { method: "GET", headers: { "Content-Type": "application/json" } });
        const data = await res.json().catch(() => ({ user: null }));
        if (!cancelled) {
          if (!res.ok || !data?.user) {
            router.replace("/admin/login");
            return;
          }
          setUid(data.user.uid); setAuthReady(true);
        }
      } catch {
        if (!cancelled) {
          router.replace("/admin/login");
        }
      }
    }
    check();
    return () => { cancelled = true; };
  }, [router]);

  /* ── Load categories ── */
  useEffect(() => {
    getAllCategories().then(setCategories).catch(() => {});
  }, []);

  /* ── Canvas scale to fit screen ── */
  useEffect(() => {
    const updateScale = () => {
      const avail = Math.min(window.innerWidth - 580, window.innerHeight - 100);
      setScale(Math.max(0.2, avail / CH));
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  /* ── Init Fabric canvas ── */
  useEffect(() => {
    if (!canvasElRef.current || !authReady) return;

    const canvas = new fabric.Canvas(canvasElRef.current, {
      width: CW, height: CH,
      backgroundColor: bgColor,
      selection: true,
      preserveObjectStacking: true,
    });
    fabricRef.current = canvas;

    const refresh = () => setLayers([...canvas.getObjects()]);
    canvas.on("object:added",    refresh);
    canvas.on("object:removed",  refresh);
    canvas.on("object:modified", refresh);
    canvas.on("selection:created", e => setSelObj(e.selected?.[0] ?? null));
    canvas.on("selection:updated", e => setSelObj(e.selected?.[0] ?? null));
    canvas.on("selection:cleared",  () => setSelObj(null));

    // load Google Fonts defaults
    FONTS.slice(0, 4).forEach(loadGoogleFont);

    return () => { canvas.dispose(); fabricRef.current = null; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady]);

  /* ── Sync bg color ── */
  useEffect(() => {
    const c = fabricRef.current;
    if (!c) return;
    (c as any).backgroundColor = bgColor;
    c.renderAll();
  }, [bgColor]);

  /* ── Helpers ── */
  const refreshLayers = useCallback(() => {
    if (fabricRef.current) setLayers([...fabricRef.current.getObjects()]);
  }, []);

  const addText = () => {
    const c = fabricRef.current; if (!c) return;
    loadGoogleFont(newFont);
    const tb = new fabric.Textbox(newText, {
      left: 80, top: CH / 2 - (newSize * 1.2),
      width: CW - 160,
      fontSize:    newSize,
      fontFamily:  newFont,
      fill:        newColor,
      textAlign:   newAlign,
      fontWeight:  newBold   ? "bold"   : "normal",
      fontStyle:   newItalic ? "italic" : "normal",
      editable:    true, selectable: true, evented: true,
      lineHeight:  1.3,
      name: newField,
    } as any);
    c.add(tb); c.setActiveObject(tb); c.renderAll();
  };

  const deleteSelected = () => {
    const c = fabricRef.current; if (!c || !selObj) return;
    c.remove(selObj); c.discardActiveObject(); c.renderAll();
    setSelObj(null);
  };

  const bringFwd = () => {
    const c = fabricRef.current; if (!c || !selObj) return;
    c.bringObjectForward(selObj); c.renderAll(); refreshLayers();
  };
  const sendBwd = () => {
    const c = fabricRef.current; if (!c || !selObj) return;
    c.sendObjectBackwards(selObj); c.renderAll(); refreshLayers();
  };

  const toggleVisible = (obj: fabric.Object) => {
    obj.set("opacity", (obj.opacity ?? 1) > 0.05 ? 0 : 1);
    fabricRef.current?.renderAll();
    refreshLayers();
  };

  const updateProp = (key: string, value: unknown) => {
    if (!selObj || !fabricRef.current) return;
    (selObj as any).set(key, value);
    if (key === "fontFamily") loadGoogleFont(value as string);
    fabricRef.current.renderAll();
  };

  /* ── Image upload → locked layer ── */
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, lock = false) => {
    const file = e.target.files?.[0]; if (!file) return;
    e.target.value = "";
    const reader = new FileReader();
    reader.onload = ev => {
      const src = ev.target?.result as string;
      const img = document.createElement("img");
      img.onload = () => {
        const fi = new fabric.FabricImage(img, {
          left: 0, top: 0,
          name: lock ? "background" : "user-image",
          selectable: !lock, evented: !lock, hasControls: !lock,
        } as any);
        const sc = lock
          ? Math.max(CW / img.width, CH / img.height)
          : Math.min(CW * 0.8 / img.width, CH * 0.8 / img.height);
        fi.scale(sc);
        if (!lock) { fi.set({ left: CW / 2 - (img.width * sc) / 2, top: CH / 2 - (img.height * sc) / 2 }); }
        const c = fabricRef.current!;
        c.add(fi);
        if (lock) c.sendObjectToBack(fi);
        else c.setActiveObject(fi);
        c.renderAll();
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  /* ── SVG upload → locked overlay ── */
  const handleSvgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    e.target.value = "";
    const reader = new FileReader();
    reader.onload = ev => {
      const svgStr = ev.target?.result as string;
      const b64 = btoa(unescape(encodeURIComponent(svgStr)));
      const src = `data:image/svg+xml;base64,${b64}`;
      const img = document.createElement("img");
      img.onload = () => {
        const fi = new fabric.FabricImage(img, {
          left: 0, top: 0, width: CW, height: CH,
          scaleX: 1, scaleY: 1,
          selectable: false, evented: false, hasControls: false,
          name: "decorative-frame",
        } as any);
        fabricRef.current?.add(fi);
        fabricRef.current?.bringObjectToFront(fi);
        fabricRef.current?.renderAll();
      };
      img.src = src;
    };
    reader.readAsText(file);
  };

  /* ── Add rectangle shape ── */
  const [rectColor, setRectColor] = useState("#D4AF37");
  const [rectOpacity, setRectOpacity] = useState(0.3);
  const addRect = () => {
    const c = fabricRef.current; if (!c) return;
    const r = new fabric.Rect({
      left: CW / 2 - 200, top: CH / 2 - 100,
      width: 400, height: 200,
      fill: rectColor, opacity: rectOpacity,
      rx: 12, ry: 12,
      selectable: true, evented: true,
    });
    c.add(r); c.setActiveObject(r); c.renderAll();
  };

  /* ── Save as template ── */
  const handleSave = async () => {
    const c = fabricRef.current;
    if (!c || !tplName.trim()) { setSaveErr("Please enter a template name."); return; }
    setSaving(true); setSaveErr("");
    try {
      c.discardActiveObject(); c.renderAll();
      const canvasJSON     = JSON.stringify(c.toJSON());
      const thumbnailBase64 = await compressToThumb(c);
      const sizeKB = Math.round((canvasJSON.length + thumbnailBase64.length) / 1024);
      if (sizeKB > 900) throw new Error(`Template too large (${sizeKB}KB). Remove or reduce some images.`);
      await createTemplate({
        name:            tplName.trim(),
        category,
        canvasJSON,
        thumbnailBase64,
        canvasWidth:     CW,
        canvasHeight:    CH,
        status:          "draft",
        isPremium:       false,
        price:           0,
        currency:        "INR",
        tags:            [],
      });
      setSaved(true);
      setTimeout(() => router.push("/admin/templates"), 1200);
    } catch (err) {
      setSaveErr(err instanceof Error ? err.message : "Save failed.");
    } finally { setSaving(false); }
  };

  /* ── Selected object properties ── */
  const isText  = selObj?.type === "textbox" || selObj?.type === "text";
  const isShape = selObj?.type === "rect" || selObj?.type === "circle";
  const isImg   = selObj?.type === "image";
  const selText = selObj as fabric.Textbox | undefined;

  if (!authReady) return (
    <div className="min-h-screen bg-[#0f0608] flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin" />
    </div>
  );

  /* ── Layout ── */
  return (
    <div className="h-screen bg-[#F5F4F1] flex flex-col overflow-hidden">

      {/* ── TOP BAR ── */}
      <header className="h-14 bg-white border-b border-zinc-200 flex items-center px-4 gap-3 flex-shrink-0 shadow-sm z-30">
        <button onClick={() => router.push("/admin/templates")}
          className="p-2 hover:bg-zinc-100 rounded-lg transition-colors text-zinc-500">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="h-5 w-px bg-zinc-200" />
        <input
          value={tplName}
          onChange={e => setTplName(e.target.value)}
          placeholder="Template Name"
          className="text-sm font-bold text-[#1a0a0c] bg-transparent border-none outline-none w-52 placeholder:text-zinc-400"
        />
        <select value={category} onChange={e => setCategory(e.target.value)}
          className="text-xs border border-zinc-200 rounded-lg px-3 py-1.5 bg-white text-zinc-600 font-semibold focus:outline-none focus:border-[#722F37]/40">
          <option value="wedding">Wedding</option>
          <option value="reception">Reception</option>
          <option value="engagement">Engagement</option>
          <option value="christian">Christian</option>
          <option value="tamil">Tamil</option>
          <option value="muslim">Muslim</option>
          <option value="modern">Modern</option>
          <option value="traditional">Traditional</option>
          {categories.map(c => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>

        <div className="ml-auto flex items-center gap-2">
          {saveErr && <p className="text-xs text-red-500 font-medium max-w-xs truncate">{saveErr}</p>}
          <button onClick={handleSave} disabled={saving || saved}
            className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white rounded-xl text-sm font-bold shadow hover:brightness-110 transition-all disabled:opacity-60">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saving ? "Saving…" : saved ? "Saved!" : "Save Template"}
          </button>
        </div>
      </header>

      {/* ── BODY ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ── LEFT PANEL ── */}
        <aside className="w-72 bg-white border-r border-zinc-200 flex flex-col overflow-hidden flex-shrink-0">

          {/* Tabs */}
          <div className="flex border-b border-zinc-100">
            {([
              { id: "text",  icon: Type,       label: "Text"  },
              { id: "image", icon: ImageIcon,   label: "Image" },
              { id: "bg",    icon: Palette,     label: "BG"    },
              { id: "shape", icon: Square,      label: "Shape" },
              { id: "svg",   icon: Layers,      label: "SVG"   },
            ] as const).map(({ id, icon: Icon, label }) => (
              <button key={id} onClick={() => setTab(id)}
                className={`flex-1 flex flex-col items-center py-2.5 text-[10px] font-bold gap-1 transition-colors ${
                  tab === id ? "text-[#722F37] border-b-2 border-[#722F37]" : "text-zinc-400 hover:text-zinc-600"
                }`}>
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">

            {/* ── TEXT TAB ── */}
            {tab === "text" && (
              <>
                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Smart Field</label>
                  <select value={newField} onChange={e => setNewField(e.target.value)}
                    className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-[#722F37]/50 bg-white font-medium">
                    {SMART_FIELDS.map(f => <option key={f.key} value={f.key}>{f.label}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Text Content</label>
                  <textarea value={newText} onChange={e => setNewText(e.target.value)} rows={2}
                    className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-[#722F37]/50 resize-none" />
                </div>

                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Font</label>
                  <select value={newFont} onChange={e => { setNewFont(e.target.value); loadGoogleFont(e.target.value); }}
                    className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-[#722F37]/50 bg-white">
                    {FONTS.map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>

                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Size</label>
                    <input type="number" value={newSize} onChange={e => setNewSize(Number(e.target.value))} min={10} max={300}
                      className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-[#722F37]/50" />
                  </div>
                  <div className="flex-1">
                    <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Color</label>
                    <input type="color" value={newColor} onChange={e => setNewColor(e.target.value)}
                      className="w-full h-[42px] border border-zinc-200 rounded-xl px-1.5 py-1 cursor-pointer" />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Style</label>
                  <div className="flex gap-2">
                    <button onClick={() => setNewAlign("left")}   className={`flex-1 py-2 rounded-lg border text-xs font-bold ${newAlign === "left"   ? "border-[#722F37] bg-[#722F37]/5 text-[#722F37]" : "border-zinc-200 text-zinc-500"}`}><AlignLeft className="w-3.5 h-3.5 mx-auto" /></button>
                    <button onClick={() => setNewAlign("center")} className={`flex-1 py-2 rounded-lg border text-xs font-bold ${newAlign === "center" ? "border-[#722F37] bg-[#722F37]/5 text-[#722F37]" : "border-zinc-200 text-zinc-500"}`}><AlignCenter className="w-3.5 h-3.5 mx-auto" /></button>
                    <button onClick={() => setNewAlign("right")}  className={`flex-1 py-2 rounded-lg border text-xs font-bold ${newAlign === "right"  ? "border-[#722F37] bg-[#722F37]/5 text-[#722F37]" : "border-zinc-200 text-zinc-500"}`}><AlignRight className="w-3.5 h-3.5 mx-auto" /></button>
                    <button onClick={() => setNewBold(b => !b)}    className={`flex-1 py-2 rounded-lg border text-xs font-bold ${newBold   ? "border-[#722F37] bg-[#722F37]/5 text-[#722F37]" : "border-zinc-200 text-zinc-500"}`}><Bold className="w-3.5 h-3.5 mx-auto" /></button>
                    <button onClick={() => setNewItalic(i => !i)} className={`flex-1 py-2 rounded-lg border text-xs font-bold ${newItalic ? "border-[#722F37] bg-[#722F37]/5 text-[#722F37]" : "border-zinc-200 text-zinc-500"}`}><Italic className="w-3.5 h-3.5 mx-auto" /></button>
                  </div>
                </div>

                {/* Preset colors */}
                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Quick Colors</label>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_COLORS.map(c => (
                      <button key={c} onClick={() => setNewColor(c)}
                        className={`w-6 h-6 rounded-full border-2 transition-all ${newColor === c ? "border-[#722F37] scale-125" : "border-zinc-200 hover:scale-110"}`}
                        style={{ background: c }} />
                    ))}
                  </div>
                </div>

                <button onClick={addText}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-[#722F37] hover:bg-[#5a2429] text-white rounded-xl text-sm font-bold transition-all mt-1">
                  <Plus className="w-4 h-4" />Add Text Layer
                </button>
              </>
            )}

            {/* ── IMAGE TAB ── */}
            {tab === "image" && (
              <>
                <p className="text-xs text-zinc-500 font-medium leading-relaxed">Upload a photo that will be <strong>moveable and resizable</strong> on the canvas.</p>
                <label className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-zinc-300 rounded-2xl py-8 cursor-pointer hover:border-[#722F37]/50 hover:bg-[#722F37]/3 transition-all">
                  <ImageIcon className="w-8 h-8 text-zinc-400" />
                  <span className="text-sm font-bold text-zinc-500">Click to upload photo</span>
                  <span className="text-xs text-zinc-400">JPG, PNG, WEBP</span>
                  <input type="file" accept="image/*" className="hidden" onChange={e => handleImageUpload(e, false)} />
                </label>
                <div className="border-t border-zinc-100 pt-4">
                  <p className="text-xs text-zinc-500 font-medium mb-3 leading-relaxed">Upload a <strong>background image</strong> — will be locked and sent to back.</p>
                  <label className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-zinc-200 rounded-2xl py-6 cursor-pointer hover:border-[#722F37]/50 transition-all">
                    <Lock className="w-6 h-6 text-zinc-400" />
                    <span className="text-sm font-bold text-zinc-500">Upload background image</span>
                    <input type="file" accept="image/*" className="hidden" onChange={e => handleImageUpload(e, true)} />
                  </label>
                </div>
              </>
            )}

            {/* ── BG TAB ── */}
            {tab === "bg" && (
              <>
                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Background Color</label>
                  <input type="color" value={bgColor} onChange={e => setBgColor(e.target.value)}
                    className="w-full h-12 border border-zinc-200 rounded-xl px-2 py-1.5 cursor-pointer" />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-2">Preset Backgrounds</label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      "#FDF6EC","#FFF5F7","#FFFDF0","#F5F0FF",
                      "#FFFFFF","#F8F4F0","#0f0608","#1a0a0c",
                      "#722F37","#D4AF37","#2C2C2C","#F0EAE2",
                    ].map(c => (
                      <button key={c} onClick={() => setBgColor(c)}
                        className={`aspect-square rounded-xl border-2 transition-all hover:scale-105 ${bgColor === c ? "border-[#722F37] scale-110" : "border-zinc-200"}`}
                        style={{ background: c }} />
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* ── SHAPE TAB ── */}
            {tab === "shape" && (
              <>
                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Shape Color</label>
                  <input type="color" value={rectColor} onChange={e => setRectColor(e.target.value)}
                    className="w-full h-12 border border-zinc-200 rounded-xl px-2 py-1.5 cursor-pointer" />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {PRESET_COLORS.map(c => (
                      <button key={c} onClick={() => setRectColor(c)}
                        className={`w-6 h-6 rounded-full border-2 transition-all ${rectColor === c ? "border-[#722F37] scale-125" : "border-zinc-200"}`}
                        style={{ background: c }} />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Opacity — {Math.round(rectOpacity * 100)}%</label>
                  <input type="range" min={0} max={1} step={0.05} value={rectOpacity} onChange={e => setRectOpacity(Number(e.target.value))}
                    className="w-full accent-[#722F37]" />
                </div>
                <button onClick={addRect}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-[#722F37] hover:bg-[#5a2429] text-white rounded-xl text-sm font-bold transition-all">
                  <Plus className="w-4 h-4" />Add Rectangle
                </button>
              </>
            )}

            {/* ── SVG TAB ── */}
            {tab === "svg" && (
              <>
                <p className="text-xs text-zinc-500 font-medium leading-relaxed">
                  Upload an SVG file (decorative frame, border, ornament). It will be added as a <strong>full-canvas locked overlay</strong> that doesn't intercept text clicks.
                </p>
                <label className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-zinc-300 rounded-2xl py-10 cursor-pointer hover:border-[#722F37]/50 transition-all">
                  <Layers className="w-8 h-8 text-zinc-400" />
                  <span className="text-sm font-bold text-zinc-500">Upload SVG overlay</span>
                  <span className="text-xs text-zinc-400">.svg files only</span>
                  <input type="file" accept=".svg,image/svg+xml" className="hidden" onChange={handleSvgUpload} />
                </label>
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                  <p className="text-xs text-amber-700 font-semibold">💡 Tip</p>
                  <p className="text-xs text-amber-600 mt-1 leading-relaxed">
                    The <strong>wedding_frame.svg</strong> I already created for you is in your Downloads folder — just upload it here!
                  </p>
                </div>
              </>
            )}
          </div>

          {/* ── LAYER LIST ── */}
          {layers.length > 0 && (
            <div className="border-t border-zinc-100 bg-zinc-50 flex-shrink-0" style={{ maxHeight: 220, overflowY: "auto" }}>
              <p className="px-4 pt-3 pb-1 text-[10px] font-black text-zinc-400 uppercase tracking-widest">Layers ({layers.length})</p>
              {[...layers].reverse().map((obj, i) => {
                const name = (obj as any).name || obj.type || "object";
                const isActive = obj === selObj;
                const isVis = (obj.opacity ?? 1) > 0.05;
                return (
                  <div key={i} onClick={() => { fabricRef.current?.setActiveObject(obj); fabricRef.current?.renderAll(); setSelObj(obj); }}
                    className={`flex items-center gap-2 px-4 py-2 cursor-pointer transition-colors text-xs font-medium ${isActive ? "bg-[#722F37]/8 text-[#722F37]" : "hover:bg-zinc-100 text-zinc-600"}`}>
                    <span className="text-[10px] w-5 h-5 rounded flex items-center justify-center bg-zinc-200 text-zinc-500 font-bold flex-shrink-0">
                      {obj.type === "textbox" ? "T" : obj.type === "image" ? "I" : "■"}
                    </span>
                    <span className="flex-1 truncate">{name}</span>
                    <button onClick={e => { e.stopPropagation(); toggleVisible(obj); }}
                      className="p-1 hover:bg-zinc-200 rounded opacity-60 hover:opacity-100">
                      {isVis ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    </button>
                    <button onClick={e => { e.stopPropagation(); fabricRef.current?.remove(obj); fabricRef.current?.renderAll(); setSelObj(null); }}
                      className="p-1 hover:bg-red-100 hover:text-red-500 rounded opacity-60 hover:opacity-100">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* ── CANVAS CENTER ── */}
        <div className="flex-1 flex items-start justify-center overflow-auto bg-[#e8e5e0] pt-6 pb-6">
          <div style={{ width: CW * scale, height: CH * scale, position: "relative", flexShrink: 0 }}>
            <div ref={wrapRef} style={{
              width: CW, height: CH,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
              boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
            }}>
              <canvas ref={canvasElRef} />
            </div>
          </div>
        </div>

        {/* ── RIGHT PROPERTIES PANEL ── */}
        <aside className="w-64 bg-white border-l border-zinc-200 flex flex-col overflow-hidden flex-shrink-0">
          <div className="px-4 py-3 border-b border-zinc-100">
            <p className="text-xs font-black text-zinc-400 uppercase tracking-widest">Properties</p>
          </div>

          {!selObj && (
            <div className="flex-1 flex items-center justify-center p-6 text-center">
              <div>
                <div className="w-12 h-12 bg-zinc-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Layers className="w-5 h-5 text-zinc-400" />
                </div>
                <p className="text-xs text-zinc-400 font-medium">Click an object on the canvas to edit its properties</p>
              </div>
            </div>
          )}

          {selObj && (
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">

              {/* Object type badge */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                  {selObj.type} {(selObj as any).name ? `· ${(selObj as any).name}` : ""}
                </span>
              </div>

              {/* Text properties */}
              {isText && selText && (
                <>
                  <div>
                    <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Font</label>
                    <select value={selText.fontFamily || "Inter"}
                      onChange={e => updateProp("fontFamily", e.target.value)}
                      className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-[#722F37]/50 bg-white">
                      {FONTS.map(f => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </div>
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Size</label>
                      <input type="number" value={selText.fontSize || 24} min={8} max={400}
                        onChange={e => updateProp("fontSize", Number(e.target.value))}
                        className="w-full border border-zinc-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none" />
                    </div>
                    <div className="flex-1">
                      <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Color</label>
                      <input type="color" value={(selText.fill as string) || "#000000"}
                        onChange={e => updateProp("fill", e.target.value)}
                        className="w-full h-[42px] border border-zinc-200 rounded-xl px-1.5 py-1 cursor-pointer" />
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {(["left","center","right"] as const).map(a => (
                      <button key={a} onClick={() => updateProp("textAlign", a)}
                        className={`flex-1 py-2 rounded-lg border text-xs font-bold transition-all ${selText.textAlign === a ? "border-[#722F37] bg-[#722F37]/5 text-[#722F37]" : "border-zinc-200 text-zinc-500"}`}>
                        {a === "left" ? <AlignLeft className="w-3.5 h-3.5 mx-auto" /> : a === "center" ? <AlignCenter className="w-3.5 h-3.5 mx-auto" /> : <AlignRight className="w-3.5 h-3.5 mx-auto" />}
                      </button>
                    ))}
                    <button onClick={() => updateProp("fontWeight", selText.fontWeight === "bold" ? "normal" : "bold")}
                      className={`flex-1 py-2 rounded-lg border text-xs font-bold transition-all ${selText.fontWeight === "bold" ? "border-[#722F37] bg-[#722F37]/5 text-[#722F37]" : "border-zinc-200 text-zinc-500"}`}>
                      <Bold className="w-3.5 h-3.5 mx-auto" />
                    </button>
                    <button onClick={() => updateProp("fontStyle", selText.fontStyle === "italic" ? "normal" : "italic")}
                      className={`flex-1 py-2 rounded-lg border text-xs font-bold transition-all ${selText.fontStyle === "italic" ? "border-[#722F37] bg-[#722F37]/5 text-[#722F37]" : "border-zinc-200 text-zinc-500"}`}>
                      <Italic className="w-3.5 h-3.5 mx-auto" />
                    </button>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Line Height</label>
                    <input type="range" min={0.8} max={3} step={0.05}
                      value={(selText as any).lineHeight || 1.3}
                      onChange={e => updateProp("lineHeight", Number(e.target.value))}
                      className="w-full accent-[#722F37]" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Letter Spacing</label>
                    <input type="range" min={-50} max={400} step={5}
                      value={(selText as any).charSpacing || 0}
                      onChange={e => updateProp("charSpacing", Number(e.target.value))}
                      className="w-full accent-[#722F37]" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Quick Colors</label>
                    <div className="flex flex-wrap gap-1.5">
                      {PRESET_COLORS.map(c => (
                        <button key={c} onClick={() => updateProp("fill", c)}
                          className="w-5 h-5 rounded-full border border-zinc-200 hover:scale-110 transition-all"
                          style={{ background: c }} />
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* Shape properties */}
              {isShape && (
                <>
                  <div>
                    <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Fill Color</label>
                    <input type="color" value={(selObj as any).fill || "#D4AF37"}
                      onChange={e => updateProp("fill", e.target.value)}
                      className="w-full h-12 border border-zinc-200 rounded-xl px-2 py-1.5 cursor-pointer" />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {PRESET_COLORS.map(c => (
                        <button key={c} onClick={() => updateProp("fill", c)}
                          className="w-5 h-5 rounded-full border border-zinc-200 hover:scale-110 transition-all"
                          style={{ background: c }} />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Opacity — {Math.round((selObj.opacity ?? 1) * 100)}%</label>
                    <input type="range" min={0} max={1} step={0.05} value={selObj.opacity ?? 1}
                      onChange={e => updateProp("opacity", Number(e.target.value))}
                      className="w-full accent-[#722F37]" />
                  </div>
                </>
              )}

              {/* Image properties */}
              {isImg && (
                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-1.5">Opacity — {Math.round((selObj.opacity ?? 1) * 100)}%</label>
                  <input type="range" min={0} max={1} step={0.05} value={selObj.opacity ?? 1}
                    onChange={e => updateProp("opacity", Number(e.target.value))}
                    className="w-full accent-[#722F37]" />
                </div>
              )}

              {/* Divider */}
              <div className="border-t border-zinc-100 pt-3 flex flex-col gap-2">
                <div className="flex gap-2">
                  <button onClick={bringFwd}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 border border-zinc-200 rounded-xl text-xs font-bold text-zinc-600 hover:bg-zinc-50 transition-all">
                    <ChevronUp className="w-3.5 h-3.5" />Forward
                  </button>
                  <button onClick={sendBwd}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 border border-zinc-200 rounded-xl text-xs font-bold text-zinc-600 hover:bg-zinc-50 transition-all">
                    <ChevronDown className="w-3.5 h-3.5" />Backward
                  </button>
                </div>
                <button onClick={deleteSelected}
                  className="w-full flex items-center justify-center gap-2 py-2.5 border border-red-200 text-red-500 rounded-xl text-xs font-bold hover:bg-red-50 transition-all">
                  <Trash2 className="w-3.5 h-3.5" />Delete Object
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
