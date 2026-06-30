"use client";

import React, { useState } from "react";
import { CmsBlock, CmsBlockType } from "@/lib/cmsService";
import { Plus, Trash2, ChevronUp, ChevronDown, Settings, Type, Image as ImageIcon, LayoutList, GripVertical } from "lucide-react";
import dynamic from 'next/dynamic';

const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false });
import 'react-quill-new/dist/quill.snow.css';

interface BlocksEditorProps {
  blocks: CmsBlock[];
  onChange: (blocks: CmsBlock[]) => void;
}

const BLOCK_TYPES: { type: CmsBlockType, label: string, icon: React.ReactNode }[] = [
  { type: "hero", label: "Hero Section", icon: <ImageIcon className="w-4 h-4" /> },
  { type: "features", label: "Features", icon: <LayoutList className="w-4 h-4" /> },
  { type: "faq", label: "FAQ", icon: <LayoutList className="w-4 h-4" /> },
  { type: "rich-text", label: "Rich Text", icon: <Type className="w-4 h-4" /> },
  { type: "dynamic-trending", label: "Trending Templates", icon: <Settings className="w-4 h-4" /> },
  { type: "dynamic-categories", label: "Popular Categories", icon: <Settings className="w-4 h-4" /> },
];

export default function BlocksEditor({ blocks, onChange }: BlocksEditorProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const addBlock = (type: CmsBlockType) => {
    const newBlock: CmsBlock = {
      id: "block-" + Date.now(),
      type,
      order: blocks.length + 1,
      visibility: "all",
      settings: {},
      content: type === "rich-text" ? "" : undefined,
      items: type === "features" || type === "faq" ? [] : undefined,
    };
    onChange([...blocks, newBlock]);
    setExpandedId(newBlock.id);
  };

  const removeBlock = (id: string) => {
    onChange(blocks.filter(b => b.id !== id));
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    if (index + direction < 0 || index + direction >= blocks.length) return;
    const newBlocks = [...blocks];
    const temp = newBlocks[index];
    newBlocks[index] = newBlocks[index + direction];
    newBlocks[index + direction] = temp;
    
    // Update order values
    newBlocks.forEach((b, i) => b.order = i + 1);
    onChange(newBlocks);
  };

  const updateBlock = (id: string, updates: Partial<CmsBlock>) => {
    onChange(blocks.map(b => b.id === id ? { ...b, ...updates } : b));
  };

  return (
    <div className="space-y-4">
      {blocks.map((block, index) => {
        const typeInfo = BLOCK_TYPES.find(t => t.type === block.type);
        const isExpanded = expandedId === block.id;

        return (
          <div key={block.id} className="bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-sm">
            {/* Block Header */}
            <div 
              className="flex items-center justify-between p-4 bg-zinc-50 border-b border-zinc-200 cursor-pointer"
              onClick={() => setExpandedId(isExpanded ? null : block.id)}
            >
              <div className="flex items-center gap-3">
                <GripVertical className="w-5 h-5 text-zinc-400" />
                <div className="flex items-center gap-2 font-semibold text-zinc-700">
                  {typeInfo?.icon} {typeInfo?.label || block.type}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={(e) => { e.stopPropagation(); moveBlock(index, -1); }}
                  disabled={index === 0}
                  className="p-1 text-zinc-400 hover:text-indigo-600 disabled:opacity-30"
                >
                  <ChevronUp className="w-5 h-5" />
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); moveBlock(index, 1); }}
                  disabled={index === blocks.length - 1}
                  className="p-1 text-zinc-400 hover:text-indigo-600 disabled:opacity-30"
                >
                  <ChevronDown className="w-5 h-5" />
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); removeBlock(block.id); }}
                  className="p-1 text-zinc-400 hover:text-red-500 ml-2"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Block Content Editor */}
            {isExpanded && (
              <div className="p-5 space-y-4">
                {/* Generic Settings */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 mb-1">Visibility</label>
                    <select 
                      value={block.visibility}
                      onChange={(e) => updateBlock(block.id, { visibility: e.target.value as any })}
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm"
                    >
                      <option value="all">All Users</option>
                      <option value="logged-in">Logged In Only</option>
                      <option value="logged-out">Logged Out Only</option>
                    </select>
                  </div>
                </div>

                {/* Specific Fields based on Type */}
                {block.type === 'rich-text' && (
                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 mb-1">Rich Text Content</label>
                    <ReactQuill 
                      theme="snow"
                      value={block.content || ""}
                      onChange={(val) => updateBlock(block.id, { content: val })}
                      className="min-h-[200px]"
                    />
                  </div>
                )}

                {block.type === 'hero' && (
                  <div className="space-y-3">
                    <input 
                      type="text" 
                      placeholder="Heading" 
                      value={block.settings?.heading || ''} 
                      onChange={e => updateBlock(block.id, { settings: { ...block.settings, heading: e.target.value } })}
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm"
                    />
                    <textarea 
                      placeholder="Subheading" 
                      value={block.settings?.subheading || ''} 
                      onChange={e => updateBlock(block.id, { settings: { ...block.settings, subheading: e.target.value } })}
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm"
                    />
                    <div className="flex gap-3">
                      <input 
                        type="text" 
                        placeholder="Button Text" 
                        value={block.settings?.buttonText || ''} 
                        onChange={e => updateBlock(block.id, { settings: { ...block.settings, buttonText: e.target.value } })}
                        className="w-1/2 px-3 py-2 border border-zinc-200 rounded-lg text-sm"
                      />
                      <input 
                        type="text" 
                        placeholder="Button URL" 
                        value={block.settings?.buttonUrl || ''} 
                        onChange={e => updateBlock(block.id, { settings: { ...block.settings, buttonUrl: e.target.value } })}
                        className="w-1/2 px-3 py-2 border border-zinc-200 rounded-lg text-sm"
                      />
                    </div>
                  </div>
                )}
                
                {/* Additional block type editors can be expanded here (features, faq, etc) */}
                {(block.type === 'features' || block.type === 'faq') && (
                  <div className="space-y-3">
                    <input 
                      type="text" 
                      placeholder="Section Heading" 
                      value={block.settings?.heading || ''} 
                      onChange={e => updateBlock(block.id, { settings: { ...block.settings, heading: e.target.value } })}
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm"
                    />
                    <p className="text-xs text-zinc-500 italic">Advanced item editing would be added here via JSON or a list editor.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* Add Block Menu */}
      <div className="pt-4 border-t border-zinc-200 mt-4">
        <h4 className="text-sm font-semibold text-zinc-700 mb-3">Add Section</h4>
        <div className="flex flex-wrap gap-2">
          {BLOCK_TYPES.map(type => (
            <button 
              key={type.type}
              onClick={() => addBlock(type.type)}
              className="flex items-center gap-1.5 px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs font-medium text-zinc-600 hover:border-indigo-300 hover:text-indigo-600 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              {type.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
