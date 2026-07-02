"use client";
/* =============================================
    TEMPLATE UPLOAD MODAL
    Drag & drop ZIP → validates → uploads to MySQL
    ============================================= */

import { useState, useRef, useCallback } from "react";
import {
  X, Upload, CheckCircle, AlertCircle, FileArchive,
  Loader2, ArrowRight, ChevronRight,
} from "lucide-react";
import { validateZip, extractZipPackage }  from "@/lib/zipExtractor";
import { uploadTemplatePackage }           from "@/lib/storageClient";
import { uploadTemplateZip } from "@/lib/api";
import type { UploadProgress, ZipPackage } from "@/lib/storageClient";
import type { WebsiteTemplate }             from "@/lib/adminTypes";
import { parsePptxToFabricJSON }           from "@/lib/pptxParser";
import { v4 as uuidv4 }                    from "uuid";

interface Props {
  open:    boolean;
  onClose: () => void;
  onDone:  (template: WebsiteTemplate) => void;
}

type Stage = "drop" | "validating" | "validated" | "uploading" | "done" | "error";

const CATEGORY_OPTIONS = [
  "Wedding", "Reception", "Engagement", "Christian Wedding",
  "Tamil Wedding", "Muslim Wedding", "Save The Date", "Modern", "Traditional",
];

export default function TemplateUploadModal({ open, onClose, onDone }: Props) {
  const [stage,        setStage]        = useState<Stage>("drop");
  const [file,         setFile]         = useState<File | null>(null);
  const [dragOver,     setDragOver]     = useState(false);
  const [errors,       setErrors]       = useState<string[]>([]);
  const [warnings,     setWarnings]     = useState<string[]>([]);
  const [progress,     setProgress]     = useState<UploadProgress>({ stage: "extracting", step: "", percent: 0 });
  const [name,         setName]         = useState("");
  const [category,     setCategory]     = useState("Wedding");
  const [tags,         setTags]         = useState("");
  const [isPremium,   setIsPremium]    = useState(false);
  const [doneTemplate, setDoneTemplate] = useState<WebsiteTemplate | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

const reset = () => {
    setStage("drop"); setFile(null); setErrors([]); setWarnings([]);
    setProgress({ stage: "extracting", step: "", percent: 0 });
    setName(""); setCategory("Wedding"); setTags(""); setDoneTemplate(null);
  };

  /* ── Handle file selection ── */
  const handleFile = useCallback(async (f: File) => {
    setFile(f);
    setStage("validating");
    setErrors([]); setWarnings([]);

    if (f.name.toLowerCase().endsWith(".pptx") || f.name.toLowerCase().endsWith(".ppt")) {
      setName(f.name.replace(/\.pptx?$/i, "").replace(/[-_]/g, " "));
      setCategory("Wedding");
      setStage("validated");
      return;
    }

    const result = await validateZip(f);
    setErrors(result.errors);
    setWarnings(result.warnings);
    if (result.templateName) setName(result.templateName);
    if (result.category)     setCategory(result.category);
    if (result.tags.length)  setTags(result.tags.join(", "));

    setStage(result.valid ? "validated" : "error");
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, [handleFile]);

/* ── Upload pipeline ── */
  const handleUpload = async () => {
    if (!file) return;
    setStage("uploading");

    try {
      let pkg: ZipPackage;
      let canvasJson: string;

      if (file.name.toLowerCase().endsWith(".pptx") || file.name.toLowerCase().endsWith(".ppt")) {
        setProgress({ stage: "extracting", step: "Processing PPTX...", percent: 5 });
        const buffer = await file.arrayBuffer();
        const result = await parsePptxToFabricJSON(buffer);
        canvasJson = JSON.stringify(result.canvasJSON);
        
        pkg = {
          templateId: uuidv4(),
          templateJson: result.canvasJSON as Record<string, unknown>,
          previewFile: null,
          configJson: null,
          assets: []
        };
      } else {
        setProgress({ stage: "extracting", step: "Extracting ZIP...", percent: 5 });
        pkg = await extractZipPackage(file);
        canvasJson = JSON.stringify(pkg.templateJson);
      }

      // 2. Upload assets to storage (patches URLs into templateJson)
      const uploaded = await uploadTemplatePackage(pkg, p => setProgress(p));

// 3. Save metadata to MySQL
       setProgress({ stage: "saving", step: "Saving to database…", percent: 97 });
       const tagArr = tags.split(",").map(t => t.trim()).filter(Boolean);
       const template = await uploadTemplateZip({
         name:      name || file.name.replace(/\.(zip|pptx?)$/i, ""),
         category,
         canvasJSON: canvasJson,
         thumbnailBase64: uploaded.previewUrl || null,
         status: "draft",
         tags: tagArr,
         isPremium: false,
       });

      setProgress({ stage: "done", step: "Done!", percent: 100 });
      setDoneTemplate(template);
      setStage("done");
    } catch (e) {
      setErrors([e instanceof Error ? e.message : "Upload failed."]);
      setStage("error");
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
          <div>
            <h2 className="text-lg font-extrabold text-zinc-900">Upload Template ZIP</h2>
            <p className="text-xs text-zinc-400 mt-0.5">template.json + preview + assets</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center transition-colors">
            <X className="w-4 h-4 text-zinc-500" />
          </button>
        </div>

        <div className="p-6 space-y-5">

          {/* ── DROP ZONE ── */}
          {(stage === "drop" || stage === "validating") && (
            <div
              onDrop={onDrop}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onClick={() => fileRef.current?.click()}
              className={`relative cursor-pointer rounded-2xl border-2 border-dashed transition-all duration-200 flex flex-col items-center justify-center py-14 gap-3
                ${dragOver ? "border-[#722F37] bg-[#722F37]/5 scale-[1.01]" : "border-zinc-200 bg-zinc-50 hover:border-[#B76E79] hover:bg-[#FFF0F3]"}`}
            >
              <input ref={fileRef} type="file" accept=".zip,.pptx,.ppt" hidden onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
              {stage === "validating" ? (
                <Loader2 className="w-10 h-10 text-[#722F37] animate-spin" />
              ) : (
                <FileArchive className={`w-10 h-10 ${dragOver ? "text-[#722F37]" : "text-zinc-300"}`} />
              )}
              <div className="text-center">
                <p className="font-bold text-zinc-700">{stage === "validating" ? "Validating..." : "Drag & Drop your ZIP or PPTX here"}</p>
                <p className="text-xs text-zinc-400 mt-0.5">or click to browse • Max 50MB</p>
              </div>
            </div>
          )}

          {/* ── VALIDATED / ERROR state ── */}
          {(stage === "validated" || stage === "error") && file && (
            <>
              {/* File info */}
              <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-50 border border-zinc-100">
                <FileArchive className="w-5 h-5 text-zinc-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-zinc-700 truncate">{file.name}</p>
                  <p className="text-xs text-zinc-400">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
                {stage === "validated"
                  ? <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
                  : <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                }
              </div>

              {/* Errors */}
              {errors.length > 0 && (
                <div className="rounded-xl bg-red-50 border border-red-100 p-3 space-y-1">
                  {errors.map((e, i) => (
                    <p key={i} className="text-xs text-red-600 flex items-start gap-2">
                      <span className="mt-0.5">✗</span> {e}
                    </p>
                  ))}
                </div>
              )}

              {/* Warnings */}
              {warnings.length > 0 && (
                <div className="rounded-xl bg-amber-50 border border-amber-100 p-3 space-y-1">
                  {warnings.map((w, i) => (
                    <p key={i} className="text-xs text-amber-700 flex items-start gap-2">
                      <span className="mt-0.5">⚠</span> {w}
                    </p>
                  ))}
                </div>
              )}

              {/* Metadata form */}
              {stage === "validated" && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-zinc-500 mb-1">Template Name *</label>
                    <input value={name} onChange={e => setName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#B76E79]"
                      placeholder="e.g. Royal Gold Wedding" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-500 mb-1">Category</label>
                    <select value={category} onChange={e => setCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#B76E79] bg-white">
                      {CATEGORY_OPTIONS.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-500 mb-1">Tags (comma-separated)</label>
                    <input value={tags} onChange={e => setTags(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#722F37]/20 focus:border-[#B76E79]"
                      placeholder="gold, royal, floral" />
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <button onClick={reset}
                  className="flex-1 py-2.5 rounded-xl border border-zinc-200 text-sm font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors">
                  Choose Different
                </button>
                {stage === "validated" && (
                  <button onClick={handleUpload}
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white text-sm font-bold hover:brightness-105 transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#722F37]/20">
                    Upload Template <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </>
          )}

          {/* ── UPLOADING ── */}
          {stage === "uploading" && (
            <div className="space-y-5 py-4">
              <div className="text-center">
                <Loader2 className="w-12 h-12 text-[#722F37] animate-spin mx-auto mb-3" />
                <p className="font-bold text-zinc-800">{progress.step || "Uploading…"}</p>
                <p className="text-xs text-zinc-400 mt-1">Please don't close this window</p>
              </div>
              {/* Progress bar */}
              <div className="w-full bg-zinc-100 rounded-full h-2 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#722F37] to-[#D4AF37] rounded-full transition-all duration-500"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
              {/* Steps */}
              <div className="space-y-2">
                {[
                  { label: "Extract ZIP", done: progress.percent >= 10 },
                  { label: "Upload assets",      done: progress.percent >= 55 },
                  { label: "Upload template.json", done: progress.percent >= 65 },
                  { label: "Upload preview",     done: progress.percent >= 80 },
                  { label: "Save metadata",      done: progress.percent >= 97 },
                ].map(s => (
                  <div key={s.label} className="flex items-center gap-2">
                    {s.done
                      ? <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                      : <div className="w-4 h-4 rounded-full border-2 border-zinc-200 shrink-0" />
                    }
                    <span className={`text-xs ${s.done ? "text-emerald-600 font-semibold" : "text-zinc-400"}`}>{s.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── DONE ── */}
          {stage === "done" && doneTemplate && (
            <div className="text-center py-4 space-y-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/30">
                <CheckCircle className="w-8 h-8 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-zinc-900">Template Uploaded!</h3>
                <p className="text-sm text-zinc-500 mt-1">{doneTemplate.name}</p>
                <span className="inline-block mt-2 px-2 py-0.5 bg-amber-50 text-amber-700 rounded-full text-xs font-bold border border-amber-100">
                  Draft — publish to make it public
                </span>
              </div>
{(doneTemplate as any)?.preview_url && (
                 <img src={(doneTemplate as any).preview_url} alt={doneTemplate!.name}
                   className="w-24 h-auto rounded-xl mx-auto shadow-lg border border-zinc-100" />
               )}
               {(doneTemplate as any)?.previewUrl && (
                 <img src={(doneTemplate as any).previewUrl} alt={doneTemplate!.name}
                   className="w-24 h-auto rounded-xl mx-auto shadow-lg border border-zinc-100" />
               )}
              <div className="flex gap-3">
                <button onClick={() => { reset(); }} className="flex-1 py-2.5 rounded-xl border border-zinc-200 text-sm font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors">
                  Upload Another
                </button>
                <button onClick={() => { onDone(doneTemplate); onClose(); }}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#722F37] to-[#B76E79] text-white text-sm font-bold hover:brightness-105 transition-all flex items-center justify-center gap-2">
                  View Templates <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
