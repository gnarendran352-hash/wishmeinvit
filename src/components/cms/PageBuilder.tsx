"use client";

import React, { useState } from "react";
import type { PageBlock, BlockType } from "@/lib/types";

/* â”€â”€â”€ Block type metadata â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

interface BlockMeta {
  icon: string;
  label: string;
}

const BLOCK_META: Record<BlockType, BlockMeta> = {
  heading:        { icon: "H",   label: "Heading" },
  paragraph:      { icon: "¶",   label: "Paragraph" },
  image:          { icon: "🗴️",  label: "Image" },
  button:         { icon: "⬡",   label: "Button" },
  divider:        { icon: "—",   label: "Divider" },
  video:          { icon: "▶",   label: "Video" },
  gallery:        { icon: "⊞",   label: "Gallery" },
  faq:            { icon: "?",   label: "FAQ" },
  "icon-section": { icon: "★",   label: "Icon Section" },
  testimonials:   { icon: "❝",   label: "Testimonials" },
  html:           { icon: "</>", label: "Custom HTML" },
};

const BLOCK_ORDER: BlockType[] = [
  "heading", "paragraph", "image", "button", "divider",
  "video", "gallery", "faq", "icon-section", "testimonials", "html",
];

/* â”€â”€â”€ Default content per block type â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

function defaultContent(type: BlockType): Record<string, unknown> {
  switch (type) {
    case "heading":
      return { level: "h2", text: "New Heading", align: "left" };
    case "paragraph":
      return { text: "Write your content here...", align: "left" };
    case "image":
      return { url: "", alt: "", caption: "", width: "", height: "" };
    case "button":
      return { label: "Click Me", url: "#", style: "primary", size: "md", align: "left" };
    case "divider":
      return { style: "line", height: 40 };
    case "video":
      return { url: "", caption: "" };
    case "gallery":
      return { images: [{ url: "" }], columns: 3 };
    case "faq":
      return { items: [{ question: "Question?", answer: "Answer." }] };
    case "icon-section":
      return { items: [{ emoji: "★", title: "Feature", description: "Description here." }], columns: 3 };
    case "testimonials":
      return { items: [{ quote: "This is amazing!", author: "Jane Doe", title: "Happy Customer", avatar: "" }] };
    case "html":
      return { code: "<!-- Custom HTML -->" };
    default:
      return {};
  }
}

/* â”€â”€â”€ Props â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

interface PageBuilderProps {
  blocks: PageBlock[];
  onChange: (blocks: PageBlock[]) => void;
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
/*  PageBuilder                                                                 */
/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */

export default function PageBuilder({ blocks, onChange }: PageBuilderProps) {
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [hoveredBlockId, setHoveredBlockId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  /* â”€â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

  const addBlock = (type: BlockType) => {
    const newBlock: PageBlock = {
      id: crypto.randomUUID(),
      type,
      visible: true,
      order: blocks.length,
      content: defaultContent(type),
    };
    const updated = [...blocks, newBlock];
    onChange(updated);
    setSelectedBlockId(newBlock.id);
    setShowTypePicker(false);
  };

  const deleteBlock = (id: string) => {
    onChange(blocks.filter((b) => b.id !== id));
    if (selectedBlockId === id) setSelectedBlockId(null);
  };

  const duplicateBlock = (id: string) => {
    const idx = blocks.findIndex((b) => b.id === id);
    if (idx === -1) return;
    const original = blocks[idx];
    const clone: PageBlock = {
      ...original,
      id: crypto.randomUUID(),
      content: JSON.parse(JSON.stringify(original.content)),
      order: original.order + 1,
    };
    const updated = [...blocks.slice(0, idx + 1), clone, ...blocks.slice(idx + 1)];
    onChange(updated.map((b, i) => ({ ...b, order: i })));
    setSelectedBlockId(clone.id);
  };

  const moveBlock = (id: string, dir: "up" | "down") => {
    const idx = blocks.findIndex((b) => b.id === id);
    if (idx === -1) return;
    const newIdx = dir === "up" ? idx - 1 : idx + 1;
    if (newIdx < 0 || newIdx >= blocks.length) return;
    const updated = [...blocks];
    [updated[idx], updated[newIdx]] = [updated[newIdx], updated[idx]];
    onChange(updated.map((b, i) => ({ ...b, order: i })));
  };

  const toggleVisible = (id: string) => {
    onChange(blocks.map((b) => (b.id === id ? { ...b, visible: !b.visible } : b)));
  };

  const handleDragStart = (id: string) => { setDraggedId(id); };
  const handleDragOver = (e: React.DragEvent, id: string) => { e.preventDefault(); setDragOverId(id); };
  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) { setDraggedId(null); setDragOverId(null); return; }
    const fromIdx = blocks.findIndex(b => b.id === draggedId);
    const toIdx   = blocks.findIndex(b => b.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const updated = [...blocks];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);
    onChange(updated.map((b, i) => ({ ...b, order: i })));
    setDraggedId(null); setDragOverId(null);
  };
  const handleDragEnd = () => { setDraggedId(null); setDragOverId(null); };

    const updateBlockContent = (id: string, content: Record<string, unknown>) => {
    onChange(blocks.map((b) => (b.id === id ? { ...b, content } : b)));
  };

  const selectedBlock = blocks.find((b) => b.id === selectedBlockId) ?? null;

  /* â”€â”€â”€ Shared input style â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  const inp =
    "w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-[#722F37] focus:ring-1 focus:ring-[#722F37]/40 transition";
  const lbl = "block text-xs font-semibold text-zinc-400 mb-1 uppercase tracking-wider";

  /* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
     LEFT PANEL â€” block list
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

  const renderBlockList = () => (
    <div className="flex flex-col h-full bg-zinc-950 border-r border-zinc-800">
      {/* Header */}
      <div className="px-4 py-3 border-b border-zinc-800 flex items-center gap-2">
        <span className="text-sm font-bold text-zinc-100">Blocks</span>
        <span className="bg-[#722F37]/20 text-[#c97d87] text-xs font-bold rounded-full px-2 py-0.5">
          {blocks.length}
        </span>
      </div>

      {/* Block items */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {blocks.length === 0 && (
          <div className="text-center py-10 text-zinc-600 text-sm">
            No blocks yet. Add one below.
          </div>
        )}
        {blocks.map((block, idx) => {
          const meta = BLOCK_META[block.type];
          const isSelected = block.id === selectedBlockId;
          const isHovered = block.id === hoveredBlockId;

          return (
            <div
              key={block.id}
              draggable
              onDragStart={() => handleDragStart(block.id)}
              onDragOver={(e) => handleDragOver(e, block.id)}
              onDrop={(e) => handleDrop(e, block.id)}
              onDragEnd={handleDragEnd}
              onClick={() => setSelectedBlockId(block.id)}
              onMouseEnter={() => setHoveredBlockId(block.id)}
              onMouseLeave={() => setHoveredBlockId(null)}
              className={`relative flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer transition-all group ${
                isSelected
                  ? "bg-[#722F37]/15 border-l-2 border-[#722F37]"
                  : "hover:bg-zinc-800/60 border-l-2 border-transparent"
              } ${!block.visible ? "opacity-50" : ""} ${dragOverId === block.id && draggedId !== block.id ? "ring-2 ring-[#722F37] ring-inset" : ""} ${draggedId === block.id ? "opacity-40" : ""}`}
            >
              {/* Drag handle */}
              <span className="text-zinc-600 text-xs select-none cursor-grab">⠿</span>

              {/* Icon */}
              <span
                className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-md flex-shrink-0 ${
                  isSelected ? "bg-[#722F37] text-white" : "bg-zinc-800 text-zinc-400"
                }`}
              >
                {meta.icon}
              </span>

              {/* Label */}
              <div className="flex-1 min-w-0">
                <p className={`text-xs font-semibold truncate ${isSelected ? "text-zinc-100" : "text-zinc-300"}`}>
                  {meta.label}
                </p>
                {(() => {
                  const preview =
                    (block.content.text as string) ||
                    (block.content.label as string) ||
                    (block.content.url as string) ||
                    (block.content.code as string);
                  return preview ? (
                    <p className="text-[10px] text-zinc-500 truncate">{String(preview).slice(0, 36)}</p>
                  ) : null;
                })()}
              </div>

              {/* Action buttons (shown on hover or selected) */}
              {(isHovered || isSelected) && (
                <div className="flex items-center gap-0.5 flex-shrink-0">
                  {/* Move up */}
                  <button
                    onClick={(e) => { e.stopPropagation(); moveBlock(block.id, "up"); }}
                    disabled={idx === 0}
                    className="w-5 h-5 rounded flex items-center justify-center text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition text-[10px]"
                    title="Move up"
                  >
                    â–²
                  </button>
                  {/* Move down */}
                  <button
                    onClick={(e) => { e.stopPropagation(); moveBlock(block.id, "down"); }}
                    disabled={idx === blocks.length - 1}
                    className="w-5 h-5 rounded flex items-center justify-center text-zinc-400 hover:text-zinc-100 hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition text-[10px]"
                    title="Move down"
                  >
                    â–¼
                  </button>
                  {/* Duplicate */}
                  <button
                    onClick={(e) => { e.stopPropagation(); duplicateBlock(block.id); }}
                    className="w-5 h-5 rounded flex items-center justify-center text-zinc-400 hover:text-blue-400 hover:bg-zinc-700 transition text-[10px]"
                    title="Duplicate"
                  >+</button>
                  {/* Visibility */}
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleVisible(block.id); }}
                    className={`w-5 h-5 rounded flex items-center justify-center hover:bg-zinc-700 transition text-[10px] ${
                      block.visible ? "text-zinc-400 hover:text-zinc-100" : "text-zinc-600 hover:text-zinc-400"
                    }`}
                    title={block.visible ? "👁" : "○"}
                  >
                    {block.visible ? "👁" : "○"}
                  </button>
                  {/* Delete */}
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteBlock(block.id); }}
                    className="w-5 h-5 rounded flex items-center justify-center text-zinc-600 hover:text-red-400 hover:bg-zinc-700 transition text-[10px]"
                    title="Delete"
                  >✕</button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Block button */}
      <div className="p-3 border-t border-zinc-800 relative">
        <button
          onClick={() => setShowTypePicker(!showTypePicker)}
          className="w-full flex items-center justify-center gap-2 bg-[#722F37] hover:bg-[#8b3a44] text-white text-sm font-semibold rounded-lg py-2.5 transition-all shadow-md hover:shadow-[#722F37]/30"
        >
          <span className="text-lg leading-none">+</span>
          Add Block
        </button>

        {/* Type picker dropdown */}
        {showTypePicker && (
          <div className="absolute bottom-full left-3 right-3 mb-2 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden z-10">
            <div className="p-2 grid grid-cols-2 gap-1">
              {BLOCK_ORDER.map((type) => {
                const m = BLOCK_META[type];
                return (
                  <button
                    key={type}
                    onClick={() => addBlock(type)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[#722F37]/20 hover:text-[#c97d87] text-zinc-300 text-xs font-medium transition text-left"
                  >
                    <span className="text-base">{m.icon}</span>
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  /* â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
     RIGHT PANEL â€” block editor
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

  const renderBlockEditor = () => {
    if (!selectedBlock) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center text-zinc-600 gap-3">
          <div className="text-5xl">âŠž</div>
          <p className="text-sm font-medium">Select a block to edit its content</p>
          <p className="text-xs text-zinc-700">or add a new block from the left panel</p>
        </div>
      );
    }

    const { type, content } = selectedBlock;
    const update = (patch: Record<string, unknown>) =>
      updateBlockContent(selectedBlock.id, { ...content, ...patch });

    /* â”€â”€ Heading â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
    if (type === "heading") {
      return (
        <div className="space-y-4">
          <EditorFieldRow>
            <label className={lbl}>Level</label>
            <select className={inp} value={(content.level as string) || "h2"} onChange={(e) => update({ level: e.target.value })}>
              {["h1", "h2", "h3", "h4", "h5", "h6"].map((l) => (
                <option key={l} value={l}>{l.toUpperCase()}</option>
              ))}
            </select>
          </EditorFieldRow>
          <EditorFieldRow>
            <label className={lbl}>Text</label>
            <input className={inp} type="text" value={(content.text as string) || ""} onChange={(e) => update({ text: e.target.value })} placeholder="Heading text..." />
          </EditorFieldRow>
          <EditorFieldRow>
            <label className={lbl}>Alignment</label>
            <AlignButtons value={(content.align as string) || "left"} onChange={(v) => update({ align: v })} />
          </EditorFieldRow>
        </div>
      );
    }

    /* â”€â”€ Paragraph â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
    if (type === "paragraph") {
      return (
        <div className="space-y-4">
          <EditorFieldRow>
            <label className={lbl}>Content</label>
            <textarea
              className={`${inp} min-h-[160px] resize-y`}
              value={(content.text as string) || ""}
              onChange={(e) => update({ text: e.target.value })}
              placeholder="Write your paragraph..."
            />
          </EditorFieldRow>
          <EditorFieldRow>
            <label className={lbl}>Alignment</label>
            <AlignButtons value={(content.align as string) || "left"} onChange={(v) => update({ align: v })} />
          </EditorFieldRow>
        </div>
      );
    }

    /* â”€â”€ Image â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
    if (type === "image") {
      return (
        <div className="space-y-4">
          <EditorFieldRow>
            <label className={lbl}>Image URL</label>
            <input className={inp} type="url" value={(content.url as string) || ""} onChange={(e) => update({ url: e.target.value })} placeholder="https://..." />
          </EditorFieldRow>
          <EditorFieldRow>
            <label className={lbl}>Alt Text</label>
            <input className={inp} type="text" value={(content.alt as string) || ""} onChange={(e) => update({ alt: e.target.value })} placeholder="Describe the image..." />
          </EditorFieldRow>
          <EditorFieldRow>
            <label className={lbl}>Caption</label>
            <textarea className={`${inp} min-h-[80px] resize-y`} value={(content.caption as string) || ""} onChange={(e) => update({ caption: e.target.value })} placeholder="Optional caption..." />
          </EditorFieldRow>
          <div className="grid grid-cols-2 gap-3">
            <EditorFieldRow>
              <label className={lbl}>Width (px)</label>
              <input className={inp} type="number" value={(content.width as string) || ""} onChange={(e) => update({ width: e.target.value })} placeholder="auto" />
            </EditorFieldRow>
            <EditorFieldRow>
              <label className={lbl}>Height (px)</label>
              <input className={inp} type="number" value={(content.height as string) || ""} onChange={(e) => update({ height: e.target.value })} placeholder="auto" />
            </EditorFieldRow>
          </div>
        </div>
      );
    }

    /* â”€â”€ Button â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
    if (type === "button") {
      return (
        <div className="space-y-4">
          <EditorFieldRow>
            <label className={lbl}>Label</label>
            <input className={inp} type="text" value={(content.label as string) || ""} onChange={(e) => update({ label: e.target.value })} placeholder="Button text..." />
          </EditorFieldRow>
          <EditorFieldRow>
            <label className={lbl}>URL</label>
            <input className={inp} type="url" value={(content.url as string) || ""} onChange={(e) => update({ url: e.target.value })} placeholder="https://..." />
          </EditorFieldRow>
          <div className="grid grid-cols-2 gap-3">
            <EditorFieldRow>
              <label className={lbl}>Style</label>
              <select className={inp} value={(content.style as string) || "primary"} onChange={(e) => update({ style: e.target.value })}>
                <option value="primary">Primary</option>
                <option value="outline">Outline</option>
                <option value="ghost">Ghost</option>
                <option value="danger">Danger</option>
              </select>
            </EditorFieldRow>
            <EditorFieldRow>
              <label className={lbl}>Size</label>
              <select className={inp} value={(content.size as string) || "md"} onChange={(e) => update({ size: e.target.value })}>
                <option value="sm">Small</option>
                <option value="md">Medium</option>
                <option value="lg">Large</option>
              </select>
            </EditorFieldRow>
          </div>
          <EditorFieldRow>
            <label className={lbl}>Alignment</label>
            <AlignButtons value={(content.align as string) || "left"} onChange={(v) => update({ align: v })} />
          </EditorFieldRow>
        </div>
      );
    }

    /* â”€â”€ Divider â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
    if (type === "divider") {
      return (
        <div className="space-y-4">
          <EditorFieldRow>
            <label className={lbl}>Style</label>
            <select className={inp} value={(content.style as string) || "line"} onChange={(e) => update({ style: e.target.value })}>
              <option value="line">Line</option>
              <option value="dots">Dots</option>
              <option value="spacer">Spacer</option>
            </select>
          </EditorFieldRow>
          {(content.style as string) === "spacer" && (
            <EditorFieldRow>
              <label className={lbl}>Height (px)</label>
              <input className={inp} type="number" value={(content.height as number) || 40} onChange={(e) => update({ height: Number(e.target.value) })} />
            </EditorFieldRow>
          )}
        </div>
      );
    }

    /* â”€â”€ Video â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
    if (type === "video") {
      return (
        <div className="space-y-4">
          <EditorFieldRow>
            <label className={lbl}>Video URL</label>
            <input className={inp} type="url" value={(content.url as string) || ""} onChange={(e) => update({ url: e.target.value })} placeholder="YouTube or Vimeo URL..." />
          </EditorFieldRow>
          <EditorFieldRow>
            <label className={lbl}>Caption</label>
            <input className={inp} type="text" value={(content.caption as string) || ""} onChange={(e) => update({ caption: e.target.value })} placeholder="Optional caption..." />
          </EditorFieldRow>
        </div>
      );
    }

    /* â”€â”€ Gallery â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
    if (type === "gallery") {
      const images = (content.images as { url: string }[]) || [];
      const setImages = (imgs: { url: string }[]) => update({ images: imgs });
      return (
        <div className="space-y-4">
          <EditorFieldRow>
            <label className={lbl}>Columns</label>
            <select className={inp} value={(content.columns as number) || 3} onChange={(e) => update({ columns: Number(e.target.value) })}>
              <option value={2}>2 Columns</option>
              <option value={3}>3 Columns</option>
              <option value={4}>4 Columns</option>
            </select>
          </EditorFieldRow>
          <EditorFieldRow>
            <label className={lbl}>Images</label>
            <div className="space-y-2">
              {images.map((img, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    className={`${inp} flex-1`}
                    type="url"
                    value={img.url}
                    onChange={(e) => { const n = [...images]; n[i] = { url: e.target.value }; setImages(n); }}
                    placeholder="https://..."
                  />
                  <button
                    onClick={() => setImages(images.filter((_, j) => j !== i))}
                    className="w-8 h-8 rounded-lg bg-zinc-800 hover:bg-red-900/40 text-zinc-400 hover:text-red-400 flex items-center justify-center flex-shrink-0 transition text-xs"
                  >
                    âœ•
                  </button>
                </div>
              ))}
              <button
                onClick={() => setImages([...images, { url: "" }])}
                className="w-full py-1.5 rounded-lg border border-dashed border-zinc-700 hover:border-[#722F37] text-zinc-500 hover:text-[#c97d87] text-xs font-medium transition"
              >
                + Add Image
              </button>
            </div>
          </EditorFieldRow>
        </div>
      );
    }

    /* â”€â”€ FAQ â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
    if (type === "faq") {
      const items = (content.items as { question: string; answer: string }[]) || [];
      const setItems = (v: { question: string; answer: string }[]) => update({ items: v });
      return (
        <div className="space-y-4">
          {items.map((item, i) => (
            <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-zinc-500 uppercase">Item {i + 1}</span>
                <button
                  onClick={() => setItems(items.filter((_, j) => j !== i))}
                  className="text-zinc-600 hover:text-red-400 text-xs transition"
                >
                  Remove
                </button>
              </div>
              <div>
                <label className={lbl}>Question</label>
                <input
                  className={inp}
                  type="text"
                  value={item.question}
                  onChange={(e) => { const n = [...items]; n[i] = { ...n[i], question: e.target.value }; setItems(n); }}
                  placeholder="Question..."
                />
              </div>
              <div>
                <label className={lbl}>Answer</label>
                <textarea
                  className={`${inp} min-h-[80px] resize-y`}
                  value={item.answer}
                  onChange={(e) => { const n = [...items]; n[i] = { ...n[i], answer: e.target.value }; setItems(n); }}
                  placeholder="Answer..."
                />
              </div>
            </div>
          ))}
          <button
            onClick={() => setItems([...items, { question: "", answer: "" }])}
            className="w-full py-2 rounded-xl border border-dashed border-zinc-700 hover:border-[#722F37] text-zinc-500 hover:text-[#c97d87] text-xs font-medium transition"
          >
            + Add FAQ Item
          </button>
        </div>
      );
    }

    /* â”€â”€ Icon Section â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
    if (type === "icon-section") {
      const items = (content.items as { emoji: string; title: string; description: string }[]) || [];
      const setItems = (v: { emoji: string; title: string; description: string }[]) => update({ items: v });
      return (
        <div className="space-y-4">
          <EditorFieldRow>
            <label className={lbl}>Columns</label>
            <select className={inp} value={(content.columns as number) || 3} onChange={(e) => update({ columns: Number(e.target.value) })}>
              <option value={2}>2 Columns</option>
              <option value={3}>3 Columns</option>
              <option value={4}>4 Columns</option>
            </select>
          </EditorFieldRow>
          {items.map((item, i) => (
            <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-zinc-500 uppercase">Card {i + 1}</span>
                <button onClick={() => setItems(items.filter((_, j) => j !== i))} className="text-zinc-600 hover:text-red-400 text-xs transition">Remove</button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className={lbl}>Emoji</label>
                  <input className={inp} type="text" value={item.emoji} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], emoji: e.target.value }; setItems(n); }} placeholder="â˜…" />
                </div>
                <div className="col-span-2">
                  <label className={lbl}>Title</label>
                  <input className={inp} type="text" value={item.title} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], title: e.target.value }; setItems(n); }} placeholder="Feature title..." />
                </div>
              </div>
              <div>
                <label className={lbl}>Description</label>
                <textarea className={`${inp} min-h-[60px] resize-y`} value={item.description} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], description: e.target.value }; setItems(n); }} placeholder="Short description..." />
              </div>
            </div>
          ))}
          <button
            onClick={() => setItems([...items, { emoji: "â˜…", title: "", description: "" }])}
            className="w-full py-2 rounded-xl border border-dashed border-zinc-700 hover:border-[#722F37] text-zinc-500 hover:text-[#c97d87] text-xs font-medium transition"
          >
            + Add Card
          </button>
        </div>
      );
    }

    /* â”€â”€ Testimonials â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
    if (type === "testimonials") {
      const items = (content.items as { quote: string; author: string; title: string; avatar: string }[]) || [];
      const setItems = (v: { quote: string; author: string; title: string; avatar: string }[]) => update({ items: v });
      return (
        <div className="space-y-4">
          {items.map((item, i) => (
            <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-zinc-500 uppercase">Testimonial {i + 1}</span>
                <button onClick={() => setItems(items.filter((_, j) => j !== i))} className="text-zinc-600 hover:text-red-400 text-xs transition">Remove</button>
              </div>
              <div>
                <label className={lbl}>Quote</label>
                <textarea className={`${inp} min-h-[80px] resize-y`} value={item.quote} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], quote: e.target.value }; setItems(n); }} placeholder="The testimonial quote..." />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={lbl}>Author Name</label>
                  <input className={inp} type="text" value={item.author} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], author: e.target.value }; setItems(n); }} placeholder="Jane Doe" />
                </div>
                <div>
                  <label className={lbl}>Author Title</label>
                  <input className={inp} type="text" value={item.title} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], title: e.target.value }; setItems(n); }} placeholder="Happy Customer" />
                </div>
              </div>
              <div>
                <label className={lbl}>Avatar URL</label>
                <input className={inp} type="url" value={item.avatar} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], avatar: e.target.value }; setItems(n); }} placeholder="https://..." />
              </div>
            </div>
          ))}
          <button
            onClick={() => setItems([...items, { quote: "", author: "", title: "", avatar: "" }])}
            className="w-full py-2 rounded-xl border border-dashed border-zinc-700 hover:border-[#722F37] text-zinc-500 hover:text-[#c97d87] text-xs font-medium transition"
          >
            + Add Testimonial
          </button>
        </div>
      );
    }

    /* â”€â”€ Custom HTML â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
    if (type === "html") {
      return (
        <div className="space-y-4">
          <EditorFieldRow>
            <label className={lbl}>HTML Code</label>
            <textarea
              className={`${inp} min-h-[260px] resize-y font-mono text-xs`}
              value={(content.code as string) || ""}
              onChange={(e) => update({ code: e.target.value })}
              placeholder="<!-- Paste your custom HTML here -->"
              spellCheck={false}
            />
          </EditorFieldRow>
        </div>
      );
    }

    return null;
  };

  /* â”€â”€â”€ Main render â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

  return (
    <div className="flex h-full rounded-xl overflow-hidden border border-zinc-800 shadow-xl" style={{ minHeight: 500 }}>
      {/* Left: block list (fixed 320px) */}
      <div className="w-80 flex-shrink-0">{renderBlockList()}</div>

      {/* Right: block editor */}
      <div className="flex-1 bg-zinc-950 overflow-y-auto">
        {selectedBlock ? (
          <div className="p-5">
            {/* Editor header */}
            <div className="flex items-center gap-3 mb-5 pb-4 border-b border-zinc-800">
              <div className="w-8 h-8 bg-[#722F37]/20 rounded-lg flex items-center justify-center text-sm font-bold text-[#c97d87]">
                {BLOCK_META[selectedBlock.type].icon}
              </div>
              <div>
                <h3 className="text-sm font-bold text-zinc-100">{BLOCK_META[selectedBlock.type].label}</h3>
                <p className="text-[10px] text-zinc-600">Block ID: {selectedBlock.id.slice(0, 8)}â€¦</p>
              </div>
              {/* Visibility toggle */}
              <button
                onClick={() => toggleVisible(selectedBlock.id)}
                className={`ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  selectedBlock.visible
                    ? "bg-emerald-900/30 text-emerald-400 hover:bg-emerald-900/50"
                    : "bg-zinc-800 text-zinc-500 hover:bg-zinc-700"
                }`}
              >
                {selectedBlock.visible ? "ðŸ‘ Visible" : "○ Hidden"}
              </button>
            </div>

            {/* Block-specific fields */}
            {renderBlockEditor()}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-zinc-700 gap-4" style={{ minHeight: 300 }}>
            <div className="text-6xl opacity-30">âŠž</div>
            <p className="text-sm font-semibold">Select a block to edit</p>
            <p className="text-xs opacity-60">Click any block in the left panel</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* â”€â”€â”€ Sub-components â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

function EditorFieldRow({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
}

function AlignButtons({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const options = [
    { v: "left", label: "â¬¡ Left" },
    { v: "center", label: "â¬¢ Center" },
    { v: "right", label: "â¬¡ Right" },
  ];
  return (
    <div className="flex gap-1">
      {options.map((o) => (
        <button
          key={o.v}
          onClick={() => onChange(o.v)}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition ${
            value === o.v
              ? "bg-[#722F37] border-[#722F37] text-white"
              : "bg-zinc-900 border-zinc-700 text-zinc-400 hover:border-[#722F37]/60 hover:text-zinc-200"
          }`}
        >
          {o.v.charAt(0).toUpperCase() + o.v.slice(1)}
        </button>
      ))}
    </div>
  );
}

