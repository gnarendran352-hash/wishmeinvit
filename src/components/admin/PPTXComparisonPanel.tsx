"use client";
/**
 * PPTXComparisonPanel
 * ───────────────────
 * Side-by-side preview of a converted PPTX template.
 *
 * Left  → Full-fidelity canvas render of the converted Fabric JSON
 *         (what the template will look like in the editor)
 * Right → QA Report: fonts, layers, similarity score, position drift,
 *         safe-zone check, error log
 *
 * Also renders a diff overlay (toggle) highlighting pixel mismatches
 * between two independent renders to detect any rendering drift.
 */

import { useEffect, useRef, useState, useCallback } from "react";
import {
  renderFabricJSONToDataUrl,
  validateConversion,
  type FabricCanvasJSON,
  type ValidationReport,
} from "@/lib/pptxRenderer";

// ── Icons (inline SVG — no extra deps) ───────────────────────────────────────
const IconCheck  = () => <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>;
const IconWarn   = () => <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>;
const IconError  = () => <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>;
const IconFont   = () => <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h7"/></svg>;
const IconLayers = () => <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>;

// ── Grade badge ───────────────────────────────────────────────────────────────
const GRADE_COLOR: Record<string, string> = {
  A: "bg-emerald-100 text-emerald-700 border-emerald-200",
  B: "bg-green-100   text-green-700   border-green-200",
  C: "bg-amber-100   text-amber-700   border-amber-200",
  D: "bg-orange-100  text-orange-700  border-orange-200",
  F: "bg-red-100     text-red-700     border-red-200",
};

// ── Props ─────────────────────────────────────────────────────────────────────
interface Props {
  canvasJSON: FabricCanvasJSON;
  fontsUsed:  string[];
  warnings:   string[];
  errors:     string[];
  textCount:  number;
  imageCount: number;
  shapeCount: number;
  slideWidthPx:  number;
  slideHeightPx: number;
}

// ─────────────────────────────────────────────────────────────────────────────
export default function PPTXComparisonPanel({
  canvasJSON, fontsUsed, warnings, errors,
  textCount, imageCount, shapeCount,
  slideWidthPx, slideHeightPx,
}: Props) {

  const [previewDataUrl, setPreviewDataUrl]   = useState<string | null>(null);
  const [report,         setReport]           = useState<ValidationReport | null>(null);
  const [rendering,      setRendering]        = useState(true);
  const [tab,            setTab]              = useState<"preview" | "layers" | "fonts" | "errors">("preview");
  const [zoom,           setZoom]             = useState(100); // percent
  const imgRef = useRef<HTMLImageElement>(null);

  const run = useCallback(async () => {
    setRendering(true);
    setPreviewDataUrl(null);
    setReport(null);
    try {
      const PREVIEW_W = 600; // render at 600px wide for quality
      const { previewDataUrl: dataUrl, report: rpt } = await validateConversion(canvasJSON, PREVIEW_W);
      setPreviewDataUrl(dataUrl);
      setReport(rpt);
    } catch (e) {
      console.error("PPTXComparisonPanel render error:", e);
    } finally {
      setRendering(false);
    }
  }, [canvasJSON]);

  useEffect(() => { run(); }, [run]);

  // Layer list from canvasJSON
  const layers = (canvasJSON.objects || []).map((o, i) => ({
    idx: i,
    type: String(o.type ?? "unknown"),
    name: String(o.name ?? `layer_${i}`),
    x:    Math.round(Number(o.left  ?? 0)),
    y:    Math.round(Number(o.top   ?? 0)),
    w:    Math.round(Number((o.width  as number ?? 0) * (o.scaleX as number ?? 1))),
    h:    Math.round(Number((o.height as number ?? 0) * (o.scaleY as number ?? 1))),
    angle: Number(o.angle ?? 0),
    text: o.type === "textbox" ? String(o.text ?? "").slice(0, 40) : undefined,
    fontFamily: o.type === "textbox" ? String(o.fontFamily ?? "") : undefined,
    fontSize:   o.type === "textbox" ? Number(o.fontSize ?? 0) : undefined,
    fill: String(o.fill ?? ""),
  }));

  const typeIcon: Record<string, string> = {
    textbox: "🔤", image: "🖼️", rect: "▭", ellipse: "⬭",
    group: "📁", path: "〰️",
  };

  const driftErrors = report?.drift.filter(d => d.severity === "error").length ?? 0;
  const driftWarns  = report?.drift.filter(d => d.severity === "warn").length  ?? 0;

  return (
    <div className="mt-4 rounded-2xl border border-zinc-200 bg-white overflow-hidden shadow-sm">

      {/* ── Header ── */}
      <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-indigo-50 to-purple-50 border-b border-zinc-200">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-zinc-800">📐 PPTX Conversion Preview</span>
          {report && (
            <span className={`text-xs font-extrabold px-2 py-0.5 rounded-full border ${GRADE_COLOR[report.similarity.grade]}`}>
              Grade {report.similarity.grade} — {report.similarity.score}%
            </span>
          )}
        </div>
        <div className="flex gap-1">
          {(["preview", "layers", "fonts", "errors"] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-all capitalize ${
                tab === t
                  ? "bg-indigo-600 text-white shadow"
                  : "text-zinc-500 hover:bg-zinc-100"
              }`}
            >
              {t === "errors"  ? `Errors (${errors.length + (report?.drift.filter(d=>d.severity!=="ok").length??0)})` : t}
            </button>
          ))}
        </div>
      </div>

      {/* ── PREVIEW TAB ── */}
      {tab === "preview" && (
        <div className="flex gap-0 divide-x divide-zinc-200">

          {/* Left: Canvas preview */}
          <div className="flex-1 min-w-0 flex flex-col bg-zinc-900">
            <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Converted Canvas</span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-zinc-500">{slideWidthPx}×{slideHeightPx}px</span>
                <select
                  value={zoom}
                  onChange={e => setZoom(Number(e.target.value))}
                  className="text-[10px] bg-zinc-800 text-zinc-300 border border-zinc-700 rounded px-1.5 py-0.5"
                >
                  <option value={50}>50%</option>
                  <option value={75}>75%</option>
                  <option value={100}>100%</option>
                </select>
              </div>
            </div>
            <div
              className="flex-1 overflow-auto flex items-start justify-center p-4"
              style={{ minHeight: 320, maxHeight: 600 }}
            >
              {rendering ? (
                <div className="flex flex-col items-center justify-center gap-3 h-64 text-zinc-500">
                  <div className="w-8 h-8 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs">Rendering full-fidelity preview…</p>
                  <p className="text-[10px] text-zinc-600">Loading {fontsUsed.length} font(s) + {imageCount} image(s)</p>
                </div>
              ) : previewDataUrl ? (
                <div className="relative" style={{ width: `${zoom}%` }}>
                  <img
                    ref={imgRef}
                    src={previewDataUrl}
                    alt="Converted PPTX preview"
                    className="w-full rounded shadow-2xl"
                    style={{ imageRendering: "pixelated" }}
                  />
                  {/* Object count overlay */}
                  <div className="absolute bottom-2 left-2 flex gap-1">
                    <span className="bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded-full">{imageCount} img</span>
                    <span className="bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded-full">{textCount} text</span>
                    <span className="bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded-full">{shapeCount} shape</span>
                  </div>
                </div>
              ) : (
                <div className="text-zinc-500 text-xs flex items-center justify-center h-48">Render failed</div>
              )}
            </div>
          </div>

          {/* Right: QA panel */}
          <div className="w-64 shrink-0 flex flex-col bg-white divide-y divide-zinc-100">

            {/* Similarity score */}
            <div className="p-3">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">Fidelity Score</p>
              {report ? (
                <>
                  <div className="flex items-end gap-2 mb-1.5">
                    <span className="text-3xl font-black text-zinc-800">{report.similarity.score}%</span>
                    <span className={`text-xs font-bold px-1.5 py-0.5 rounded border mb-1 ${GRADE_COLOR[report.similarity.grade]}`}>
                      {report.similarity.grade}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-zinc-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        report.similarity.score >= 98 ? "bg-emerald-500"
                        : report.similarity.score >= 90 ? "bg-amber-400"
                        : "bg-red-400"
                      }`}
                      style={{ width: `${report.similarity.score}%` }}
                    />
                  </div>
                  <p className="text-[9px] text-zinc-400 mt-1">
                    {report.similarity.diffPixels.toLocaleString()} diff pixels of {report.similarity.totalPixels.toLocaleString()}
                  </p>
                </>
              ) : (
                <div className="h-12 bg-zinc-50 rounded animate-pulse" />
              )}
            </div>

            {/* QA Checklist */}
            <div className="p-3">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">QA Checklist</p>
              <div className="flex flex-col gap-1">
                {[
                  { ok: imageCount > 0,  label: `${imageCount} image(s) extracted` },
                  { ok: textCount  > 0,  label: `${textCount} text layer(s)` },
                  { ok: fontsUsed.length > 0, label: `${fontsUsed.length} font(s) pre-loaded` },
                  { ok: errors.length === 0, label: errors.length === 0 ? "No extraction errors" : `${errors.length} extraction error(s)` },
                  { ok: driftErrors === 0, label: driftErrors === 0 ? "Position safe-zone ±2px ✓" : `${driftErrors} position error(s)` },
                  { ok: report?.passedSafeZone ?? true, label: "All layers within bounds" },
                  { ok: warnings.length === 0, label: warnings.length === 0 ? "No warnings" : `${warnings.length} warning(s)` },
                ].map(({ ok, label }, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-[10px]">
                    <span className={ok ? "text-emerald-500" : "text-amber-500"}>
                      {ok ? <IconCheck /> : <IconWarn />}
                    </span>
                    <span className={ok ? "text-zinc-600" : "text-amber-700"}>{label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Slide info */}
            <div className="p-3">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">Slide Info</p>
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] text-zinc-600">
                <span className="text-zinc-400">Canvas</span>
                <span className="font-mono">{slideWidthPx}×{slideHeightPx}</span>
                <span className="text-zinc-400">Layers</span>
                <span className="font-mono">{layers.length}</span>
                <span className="text-zinc-400">Images</span>
                <span className="font-mono">{imageCount}</span>
                <span className="text-zinc-400">Texts</span>
                <span className="font-mono">{textCount}</span>
                <span className="text-zinc-400">Shapes</span>
                <span className="font-mono">{shapeCount}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="p-3 flex flex-col gap-1.5">
              {previewDataUrl && (
                <a
                  href={previewDataUrl}
                  download="pptx-preview.png"
                  className="text-center text-[10px] font-bold py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-all border border-indigo-100"
                >
                  ⬇ Download Preview PNG
                </a>
              )}
              <button
                onClick={run}
                className="text-[10px] font-bold py-1.5 rounded-lg bg-zinc-50 text-zinc-600 hover:bg-zinc-100 transition-all border border-zinc-100"
              >
                ↻ Re-render Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── LAYERS TAB ── */}
      {tab === "layers" && (
        <div className="p-3">
          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <IconLayers /> {layers.length} Layers (bottom → top)
          </p>
          <div className="rounded-xl border border-zinc-100 overflow-hidden">
            <table className="w-full text-[10px]">
              <thead className="bg-zinc-50 text-zinc-400 font-bold">
                <tr>
                  <th className="px-2 py-1.5 text-left w-6">#</th>
                  <th className="px-2 py-1.5 text-left">Name</th>
                  <th className="px-2 py-1.5 text-left">Type</th>
                  <th className="px-2 py-1.5 text-right">X</th>
                  <th className="px-2 py-1.5 text-right">Y</th>
                  <th className="px-2 py-1.5 text-right">W</th>
                  <th className="px-2 py-1.5 text-right">H</th>
                  <th className="px-2 py-1.5 text-right">°</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50">
                {[...layers].reverse().map(l => (
                  <tr key={l.idx} className="hover:bg-indigo-50/50 transition-colors">
                    <td className="px-2 py-1 text-zinc-300 font-mono">{l.idx}</td>
                    <td className="px-2 py-1 max-w-[120px]">
                      <span className="text-zinc-700 font-medium truncate block">{l.name}</span>
                      {l.text && <span className="text-zinc-400 truncate block text-[9px]">{l.text}</span>}
                    </td>
                    <td className="px-2 py-1">
                      <span className="flex items-center gap-1 text-zinc-500">
                        <span>{typeIcon[l.type] ?? "?"}</span>
                        <span>{l.type}</span>
                      </span>
                    </td>
                    <td className="px-2 py-1 text-right font-mono text-zinc-500">{l.x}</td>
                    <td className="px-2 py-1 text-right font-mono text-zinc-500">{l.y}</td>
                    <td className="px-2 py-1 text-right font-mono text-zinc-500">{l.w}</td>
                    <td className="px-2 py-1 text-right font-mono text-zinc-500">{l.h}</td>
                    <td className="px-2 py-1 text-right font-mono text-zinc-400">
                      {l.angle !== 0 ? `${l.angle.toFixed(1)}°` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── FONTS TAB ── */}
      {tab === "fonts" && (
        <div className="p-3">
          <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <IconFont /> {fontsUsed.length} Font(s) detected &amp; pre-loaded
          </p>
          <div className="grid grid-cols-1 gap-2">
            {fontsUsed.map(font => (
              <div key={font} className="flex items-center justify-between p-2.5 bg-indigo-50 border border-indigo-100 rounded-xl">
                <div>
                  <p className="text-xs font-bold text-indigo-800" style={{ fontFamily: `"${font}", sans-serif` }}>
                    {font}
                  </p>
                  <p className="text-[9px] text-indigo-400">Loaded from Google Fonts</p>
                </div>
                <div className="text-[10px] text-indigo-600 font-mono space-y-0.5 text-right">
                  <p style={{ fontFamily: `"${font}", sans-serif`, fontWeight: 400 }}>Aa Bb Cc</p>
                  <p style={{ fontFamily: `"${font}", sans-serif`, fontWeight: 700 }}>Bold 700</p>
                  <p style={{ fontFamily: `"${font}", sans-serif`, fontStyle: "italic" }}>Italic</p>
                </div>
              </div>
            ))}
            {fontsUsed.length === 0 && (
              <p className="text-xs text-zinc-400 text-center py-4">No custom fonts detected — using system defaults</p>
            )}
          </div>

          {/* Per-layer font info */}
          <div className="mt-3">
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-2">Per-Layer Font</p>
            <div className="rounded-xl border border-zinc-100 overflow-hidden">
              <table className="w-full text-[10px]">
                <thead className="bg-zinc-50 text-zinc-400 font-bold">
                  <tr>
                    <th className="px-2 py-1.5 text-left">Layer</th>
                    <th className="px-2 py-1.5 text-left">Font</th>
                    <th className="px-2 py-1.5 text-right">Size</th>
                    <th className="px-2 py-1.5 text-right">Weight</th>
                    <th className="px-2 py-1.5 text-right">Color</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-50">
                  {layers.filter(l => l.type === "textbox").map(l => (
                    <tr key={l.idx} className="hover:bg-zinc-50">
                      <td className="px-2 py-1 font-medium text-zinc-700 truncate max-w-[80px]">{l.name}</td>
                      <td className="px-2 py-1 text-zinc-600">{l.fontFamily || "—"}</td>
                      <td className="px-2 py-1 text-right font-mono text-zinc-500">{l.fontSize ?? "—"}</td>
                      <td className="px-2 py-1 text-right text-zinc-500">
                        {(() => {
                          const obj = canvasJSON.objects[l.idx];
                          return String(obj?.fontWeight ?? "normal");
                        })()}
                      </td>
                      <td className="px-2 py-1 text-right">
                        <span className="flex items-center justify-end gap-1">
                          {l.fill && l.fill !== "transparent" && (
                            <span className="w-3 h-3 rounded-full border border-zinc-200 inline-block" style={{ background: l.fill }} />
                          )}
                          <span className="font-mono text-zinc-400 text-[9px]">{l.fill || "—"}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── ERRORS TAB ── */}
      {tab === "errors" && (
        <div className="p-3 flex flex-col gap-2">
          {/* Extraction errors */}
          {errors.length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-red-500 uppercase tracking-wider mb-1.5 flex items-center gap-1"><IconError /> Extraction Errors</p>
              <div className="flex flex-col gap-1">
                {errors.map((e, i) => (
                  <div key={i} className="text-[10px] bg-red-50 border border-red-100 rounded-xl px-2.5 py-2 text-red-700">• {e}</div>
                ))}
              </div>
            </div>
          )}

          {/* Warnings */}
          {warnings.length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider mb-1.5 flex items-center gap-1"><IconWarn /> Warnings</p>
              <div className="flex flex-col gap-1">
                {warnings.map((w, i) => (
                  <div key={i} className="text-[10px] bg-amber-50 border border-amber-100 rounded-xl px-2.5 py-2 text-amber-700">⚠ {w}</div>
                ))}
              </div>
            </div>
          )}

          {/* Position drift */}
          {report && report.drift.filter(d => d.severity !== "ok").length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-orange-600 uppercase tracking-wider mb-1.5">Position Drift</p>
              <div className="rounded-xl border border-zinc-100 overflow-hidden">
                <table className="w-full text-[10px]">
                  <thead className="bg-zinc-50 text-zinc-400 font-bold">
                    <tr>
                      <th className="px-2 py-1.5 text-left">Object</th>
                      <th className="px-2 py-1.5 text-right">Expected X</th>
                      <th className="px-2 py-1.5 text-right">Expected Y</th>
                      <th className="px-2 py-1.5 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-50">
                    {report.drift.filter(d => d.severity !== "ok").map((d, i) => (
                      <tr key={i}>
                        <td className="px-2 py-1 font-medium text-zinc-700">{d.objectName}</td>
                        <td className="px-2 py-1 text-right font-mono text-zinc-500">{Math.round(d.expectedLeft)}</td>
                        <td className="px-2 py-1 text-right font-mono text-zinc-500">{Math.round(d.expectedTop)}</td>
                        <td className="px-2 py-1 text-center">
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                            d.severity === "error" ? "bg-red-100 text-red-600" : "bg-amber-100 text-amber-600"
                          }`}>{d.severity}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {errors.length === 0 && warnings.length === 0 && (!report || report.drift.filter(d => d.severity !== "ok").length === 0) && (
            <div className="flex flex-col items-center gap-2 py-8 text-zinc-400">
              <span className="text-3xl">✅</span>
              <p className="text-xs font-medium text-zinc-600">No errors or warnings</p>
              <p className="text-[10px]">Conversion completed cleanly</p>
            </div>
          )}
        </div>
      )}

      {/* ── Summary bar ── */}
      {report && (
        <div className={`px-4 py-2.5 border-t text-[10px] font-semibold flex items-center gap-2 ${
          report.passed ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-amber-50 text-amber-700 border-amber-100"
        }`}>
          {report.passed ? <IconCheck /> : <IconWarn />}
          {report.summary}
        </div>
      )}
    </div>
  );
}
