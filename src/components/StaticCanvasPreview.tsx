"use client";
import React, { useEffect, useRef } from "react";
import * as fabric from "fabric";
import { loadGoogleFont } from "@/lib/fonts";
import { FONT_CATEGORIES } from "@/lib/fonts";
import { injectBrandingLayer } from "@/lib/branding";

interface StaticCanvasPreviewProps {
  canvasJSON: any;
}

export default function StaticCanvasPreview({ canvasJSON }: StaticCanvasPreviewProps) {
  const canvasElRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<fabric.StaticCanvas | null>(null);

  useEffect(() => {
    if (!canvasElRef.current) return;
    if (fabricRef.current) {
      fabricRef.current.dispose();
    }

    let parsed: any;
    try {
      parsed = typeof canvasJSON === "string" ? JSON.parse(canvasJSON) : canvasJSON;
    } catch (e) {
      return;
    }

    const originalW = parsed.width || 1500;
    const originalH = parsed.height || 2100;

    const targetW = 300;
    const scale = targetW / originalW;
    const targetH = Math.round(originalH * scale);

    const canvas = new fabric.StaticCanvas(canvasElRef.current, {
      width: targetW,
      height: targetH,
      renderOnAddRemove: false,
    });
    fabricRef.current = canvas;

    if (Array.isArray(parsed.objects)) {
      parsed.objects = parsed.objects.map((obj: any) => ({
        ...obj,
        type: typeof obj.type === "string" ? obj.type.toLowerCase() : obj.type,
      }));
    }

    // Load fonts dynamically so text doesn't default to Times New Roman
    const fontPromises: Promise<void>[] = [];
    if (Array.isArray(parsed.objects)) {
      parsed.objects.forEach((obj: any) => {
        if (obj.fontFamily) fontPromises.push(loadGoogleFont(obj.fontFamily));
      });
    }

    let isDisposed = false;

    Promise.all(fontPromises).then(() => {
      if (isDisposed) return;
      
      // Ensure preview also shows the branding exactly as the editor and export do.
      // We assume template metadata (isPremium, showBranding) would be passed or we apply branding by default.
      // Since StaticCanvasPreview might not have these props, we'll try to extract them if they were bundled in JSON,
      // otherwise it defaults to branding = true if not explicitly premium.
      const isPremium = (parsed as any).isPremium === true || (parsed as any).type === "premium";
      const showBranding = (parsed as any).showBranding;
      const brandedJSON = injectBrandingLayer(parsed, isPremium, showBranding);
      
      canvas.loadFromJSON(brandedJSON).then(() => {
        if (isDisposed) return;
        // Fabric overrides width/height when loading from JSON, we MUST enforce the scaled dimensions
        canvas.setDimensions({ width: targetW, height: targetH });
        canvas.setZoom(scale);
        if (parsed.background) canvas.backgroundColor = parsed.background;
        
        // Wait a tiny bit for custom fonts/images to apply before final render
        setTimeout(() => {
          if (!isDisposed) canvas.renderAll();
        }, 100);
      }).catch(err => console.error("Failed to render canvas JSON:", err));
    });

    return () => {
      isDisposed = true;
      canvas.dispose();
      fabricRef.current = null;
    };
  }, [canvasJSON]);

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden flex items-center justify-center">
      <canvas ref={canvasElRef} className="w-full h-full object-cover" />
    </div>
  );
}
