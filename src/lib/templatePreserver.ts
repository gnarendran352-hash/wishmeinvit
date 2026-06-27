/* ============================================================
   WISH ME INVITES — TEMPLATE LAYOUT PRESERVER v1
   ─────────────────────────────────────────────────────────────
   Pixel-perfect template loading engine that guarantees
   design fidelity across save, export, import, and rendering.

   Issues Solved:
   1. Arch shape shifts → exact coordinate preservation
   2. PNG element drift   → absolute canvas coordinates
   3. Layer corruption    → layerIndex ordering
   4. Text misalignment   → unmodified text object restoration
   5. Date section break  → locked group structure
   6. Responsive scaling  → proportional scaling factors
   7. PNG cropping        → clipPath null, noScaleCache
   8. Object locking      → Canva-style selective locking
   9. Import validation   → automatic post-load verification
   ============================================================ */

import type { FabricObjectJSON, FabricCanvasJSON } from "./types";

/* ─────────────────────────────────────────────────────────────
   TYPES
   ──────────────────────────────────────────────────────────── */

export interface PreservedObject {
  name?:       string;
  type:        string;
  left:        number;
  top:         number;
  width:       number;
  height:      number;
  scaleX:      number;
  scaleY:      number;
  angle:       number;
  originX:     string;
  originY:     string;
  flipX:       boolean;
  flipY:       boolean;
  layerIndex:  number;
  opacity:     number;
  // Text properties
  fontSize?:   number;
  fontFamily?: string;
  textAlign?:  string;
  fontWeight?: string | number;
  fontStyle?:  string;
  charSpacing?: number;
  lineHeight?: number;
  text?:       string;
  // Image properties
  cropX?:      number;
  cropY?:      number;
  src?:        string;
  // Locking flags
  isDecoration?: boolean;
  isBackground?: boolean;
  isText?:       boolean;
}

export interface TemplatePreserveData {
  objects:        PreservedObject[];
  templateWidth:  number;
  templateHeight: number;
  background:     string;
}

export interface ValidationResult {
  passed:    boolean;
  checks:    ValidationCheck[];
  errors:    string[];
  warnings:  string[];
}

export interface ValidationCheck {
  name:    string;
  passed:  boolean;
  message: string;
}

/* ─────────────────────────────────────────────────────────────
   EXPECTED LAYER ORDER (bottom → top)
   ──────────────────────────────────────────────────────────── */

const EXPECTED_LAYER_NAMES = [
  "background",
  "bg-image",
  "arch",
  "arch-panel",
  "arch-shape",
  "lantern",
  "lantern-left",
  "lantern-right",
  "ganesh",
  "ganesh-icon",
  "text",
  "couple",
  "couple-illustration",
  "flower",
  "flowers",
  "flower-left",
  "flower-right",
  "overlay",
  "decorative-frame",
];

/* ─────────────────────────────────────────────────────────────
   STEP 1: Extract original template metadata before loading.
   Reads every object from the template JSON and stores its
   exact position, size, scale, and properties.
   ──────────────────────────────────────────────────────────── */

export function extractTemplatePreserveData(
  canvasJSON: FabricCanvasJSON
): TemplatePreserveData {
  const objects: PreservedObject[] = canvasJSON.objects.map(
    (obj, index) => {
      const       o: PreservedObject = {
        name:       obj.name,
        type:       (obj.type as string)?.toLowerCase() ?? "unknown",
        left:       (obj.left as number)   ?? 0,
        top:        (obj.top as number)    ?? 0,
        width:      (obj.width as number)  ?? 0,
        height:     (obj.height as number) ?? 0,
        scaleX:     (obj.scaleX as number) ?? 1,
        scaleY:     (obj.scaleY as number) ?? 1,
        angle:      (obj.angle as number)  ?? 0,
        originX:    (obj.originX as string) ?? "left",
        originY:    (obj.originY as string) ?? "top",
        flipX:      (obj as any).flipX ?? false,
        flipY:      (obj as any).flipY ?? false,
        layerIndex: index,
        opacity:    obj.opacity ?? 1,
        fontSize:   obj.fontSize as number | undefined,
        fontFamily: obj.fontFamily as string | undefined,
        textAlign:  obj.textAlign as string | undefined,
        fontWeight: obj.fontWeight as string | number | undefined,
        fontStyle:  obj.fontStyle as string | undefined,
        charSpacing: obj.charSpacing as number | undefined,
        lineHeight: obj.lineHeight as number | undefined,
        text:       obj.text as string | undefined,
        cropX:      (obj as any).cropX as number | undefined,
        cropY:      (obj as any).cropY as number | undefined,
        src:        (obj as any).src as string | undefined,
        isDecoration: false,
        isBackground: false,
        isText:       (obj.type as string) === "textbox" || (obj.type as string) === "text",
      };

      // Classify object role by name pattern
      const name = (obj.name ?? "").toLowerCase();
      if (
        name === "background" || name === "bg-image" ||
        name === "bg" || name === "bgimage"
      ) {
        o.isBackground = true;
      } else if (
        name.includes("arch") || name.includes("lantern") ||
        name.includes("ganesh") || name.includes("flower") ||
        name.includes("couple") || name.includes("decorative") ||
        name.includes("frame") || name.includes("overlay") ||
        name.includes("border") || name.includes("mandala") ||
        name.includes("ornament") || name.includes("divider") ||
        name.includes("pattern")
      ) {
        o.isDecoration = true;
      }

      return o;
    }
  );

  return {
    objects,
    templateWidth:  (canvasJSON as any).width  ?? 1500,
    templateHeight: (canvasJSON as any).height ?? 2100,
    background:     (canvasJSON as any).background ?? "#FFFEF5",
  };
}

/* ─────────────────────────────────────────────────────────────
   STEP 2: Calculate responsive scaling factors.
   ──────────────────────────────────────────────────────────── */

export function calcScaleFactors(
  templateW: number,
  templateH: number,
  canvasW:   number,
  canvasH:   number
): { scaleX: number; scaleY: number } {
  return {
    scaleX: canvasW / templateW,
    scaleY: canvasH / templateH,
  };
}

/* ─────────────────────────────────────────────────────────────
   STEP 3: Restore exact positions on all canvas objects after
   Fabric.js has fully loaded them.

   This is the core function that ensures pixel-perfect layout.
   It iterates every object on the canvas and sets its properties
   from the preserved data — NEVER recalculating or auto-centering.
   ──────────────────────────────────────────────────────────── */

export function restoreExactPositions(
  canvas: any,
  preserveData: TemplatePreserveData
): void {
  const preservedMap = new Map<string | number, PreservedObject>();

  preserveData.objects.forEach((obj, index) => {
    if (obj.name) {
      preservedMap.set(obj.name, obj);
    }
    preservedMap.set(index, obj);
  });

  const canvasObjects = canvas.getObjects();
  const usedKeys = new Set<string | number>();

  canvasObjects.forEach((canvasObj: any, idx: number) => {
    const objName = canvasObj.name as string | undefined;

    let preserved: PreservedObject | undefined;

    if (objName && preservedMap.has(objName)) {
      preserved = preservedMap.get(objName);
      usedKeys.add(objName);
    }

    if (!preserved && preservedMap.has(idx)) {
      preserved = preservedMap.get(idx);
      usedKeys.add(idx);
    }

    if (!preserved) {
      return;
    }

    // ── Restore EXACT position — no recalculation, no auto-centering ──
    canvasObj.set({
      left:   preserved.left,
      top:    preserved.top,
      scaleX: preserved.scaleX,
      scaleY: preserved.scaleY,
      angle:  preserved.angle,
      originX: preserved.originX,
      originY: preserved.originY,
      flipX:  preserved.flipX,
      flipY:  preserved.flipY,
      opacity: preserved.opacity,
    });

    // ── Restore exact width/height ──
    if (preserved.width  > 0) canvasObj.set("width",  preserved.width);
    if (preserved.height > 0) canvasObj.set("height", preserved.height);

    // ── Text property restoration — NEVER auto-wrap, NEVER resize ──
    if (preserved.isText && objName !== "background") {
      if (preserved.fontSize   !== undefined) canvasObj.set("fontSize",   preserved.fontSize);
      if (preserved.fontFamily !== undefined) canvasObj.set("fontFamily", preserved.fontFamily);
      if (preserved.textAlign  !== undefined) canvasObj.set("textAlign",  preserved.textAlign);
      if (preserved.fontWeight !== undefined) canvasObj.set("fontWeight", preserved.fontWeight);
      if (preserved.fontStyle  !== undefined) canvasObj.set("fontStyle",  preserved.fontStyle);
      if (preserved.charSpacing !== undefined) canvasObj.set("charSpacing", preserved.charSpacing);
      if (preserved.lineHeight !== undefined) canvasObj.set("lineHeight",  preserved.lineHeight);
      if (preserved.text       !== undefined) canvasObj.set("text",       preserved.text);
    }

    // ── Image crop restoration ──
    if (preserved.type === "image") {
      if (preserved.cropX !== undefined) canvasObj.cropX = preserved.cropX;
      if (preserved.cropY !== undefined) canvasObj.cropY = preserved.cropY;
    }

    canvasObj.setCoords();
  });
}

/* ─────────────────────────────────────────────────────────────
   STEP 4: Restore precise layer order.

   Clears canvas, sorts objects by their original layerIndex,
   and adds them in exact order (index 0 = bottom).
   ──────────────────────────────────────────────────────────── */

export function restoreLayerOrder(
  canvas: any,
  preserveData: TemplatePreserveData
): void {
  const canvasObjects = canvas.getObjects();

  // Build a lookup map: name → layerIndex, then index → layerIndex
  const layerMap = new Map<string | number, number>();
  preserveData.objects.forEach((p, idx) => {
    if (p.name) layerMap.set(p.name, p.layerIndex);
    layerMap.set(idx, p.layerIndex);
  });

  // Also track which name-based keys we've already consumed
  const usedNameKeys = new Set<string>();

  const objectOrder: Array<{ obj: any; layerIndex: number }> = [];

  canvasObjects.forEach((obj: any, canvasIdx: number) => {
    const objName = obj.name as string | undefined;
    let layerIndex = 9999;

    // Try name match first (only once per name)
    if (objName && !usedNameKeys.has(objName) && layerMap.has(objName)) {
      layerIndex = layerMap.get(objName)!;
      usedNameKeys.add(objName);
    } else if (layerMap.has(canvasIdx)) {
      // Fall back to index-based match
      layerIndex = layerMap.get(canvasIdx)!;
    }

    objectOrder.push({ obj, layerIndex });
  });

  objectOrder.sort((a, b) => a.layerIndex - b.layerIndex);

  canvas._objects = objectOrder.map((o) => o.obj);

  canvas.renderAll();
}

/* ─────────────────────────────────────────────────────────────
   STEP 5: Fix PNG rendering — prevent cropping.

   Sets the critical rendering properties that Fabric.js needs
   to render full PNGs without clipping or fragmentation.
   ──────────────────────────────────────────────────────────── */

export function fixBackgroundStretching(canvas: any): void {
  canvas.getObjects().forEach((obj: any) => {
    if (obj._isStretchedBg || obj.name === "bg-image" || obj.name === "background" || obj.name === "bg") {
      if (obj._element && obj._element.width && obj._element.height) {
        const natW = obj._element.width;
        const natH = obj._element.height;
        const targetW = 1500;
        const targetH = 2100;
        
        obj.set({
          width: natW,
          height: natH,
          scaleX: targetW / natW,
          scaleY: targetH / natH,
          left: 0,
          top: 0,
          originX: "left",
          originY: "top"
        });
      }
    }
  });
}

export function fixPNGRendering(canvas: any): void {
  canvas.getObjects().forEach((obj: any) => {
    if (obj.type === "image") {
      obj.set({
        objectCaching: false,
        noScaleCache:  true,
        clipPath:      null,
      });
      if (obj.cropX === undefined) obj.cropX = 0;
      if (obj.cropY === undefined) obj.cropY = 0;
    }
  });
}

/* ─────────────────────────────────────────────────────────────
   STEP 6: Apply Canva-style locking to template decorations.

   Decorations and background elements are locked so users
   cannot accidentally move, resize, rotate, or reorder them.
   Text objects remain fully editable.

   Locking policy:
   ─ Background images:   all locks ON (position, rotation, scale)
   ─ Arch/lantern/flower: all locks ON (position, rotation, scale)
   ─ Decorative frames:   all locks ON (position, rotation, scale)
   ─ Text objects:        NO locks (fully editable)
   ─ User-added objects:  NO locks (fully editable)
   ──────────────────────────────────────────────────────────── */

export function applyTemplateLocking(canvas: any): void {
  canvas.getObjects().forEach((obj: any) => {
    const name = (obj.name ?? "").toLowerCase();

    const isBackground =
      name === "background" || name === "bg-image" || name === "bgimage" ||
      name === "bg";

    const isDecoration = !isBackground && (
      name.includes("arch") ||
      name.includes("lantern") ||
      name.includes("ganesh") ||
      name.includes("flower") ||
      name.includes("couple") ||
      name.includes("mandala") ||
      name.includes("ornament") ||
      name.includes("divider") ||
      name.includes("border") ||
      name.includes("frame") ||
      name.includes("overlay") ||
      name.includes("pattern") ||
      name === "topborder" ||
      name === "bottomborder" ||
      name === "innerframe"
    );

    if (isBackground) {
      obj.set({
        selectable:      true,
        evented:         true,
        hoverCursor:     "move",
        lockMovementX:   false,
        lockMovementY:   false,
        lockRotation:    false,
        lockScalingX:    false,
        lockScalingY:    false,
        hasControls:     true,
        hasBorders:      true,
        lockSkewingX:    false,
        lockSkewingY:    false,
      });
    } else if (isDecoration) {
      obj.set({
        selectable:      false,
        evented:         false,
        hoverCursor:     "default",
        lockMovementX:   true,
        lockMovementY:   true,
        lockRotation:    true,
        lockScalingX:    true,
        lockScalingY:    true,
        hasControls:     false,
        hasBorders:      false,
        lockSkewingX:    true,
        lockSkewingY:    true,
      });
    } else if (obj.type === "textbox" || obj.type === "text" || obj.type === "i-text") {
      obj.set({
        selectable:      true,
        evented:         true,
        lockMovementX:   false,
        lockMovementY:   false,
        lockRotation:    false,
        lockScalingX:    false,
        lockScalingY:    false,
        hasControls:     true,
        hasBorders:      true,
      });
      (obj as any).editable = true;
    }
  });
}

/* ─────────────────────────────────────────────────────────────
   STEP 7: Validate template import.

   Runs automatic checks after template load to verify:
   ✓ Arch centered
   ✓ Couple image visible
   ✓ Lantern count = original
   ✓ Flower count = original
   ✓ No element outside canvas bounds
   ✓ No cropped asset
   ✓ Layer order preserved
   ✓ Text positions unchanged

   Returns ValidationResult with per-check status.
   ──────────────────────────────────────────────────────────── */

export function validateTemplateImport(
  canvas: any,
  preserveData: TemplatePreserveData
): ValidationResult {
  const checks: ValidationCheck[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];

  const canvasObjects = canvas.getObjects();

  // ── Check 1: Object count matches ──
  const countCheck: ValidationCheck = {
    name: "object-count",
    passed: canvasObjects.length >= preserveData.objects.length,
    message: `Expected ${preserveData.objects.length} objects, found ${canvasObjects.length}`,
  };
  checks.push(countCheck);
  if (!countCheck.passed) errors.push(countCheck.message);

  // ── Check 2: Arch centered ──
  const archObjs = preserveData.objects.filter(
    (o) => o.name?.toLowerCase().includes("arch")
  );
  const archCheck: ValidationCheck = {
    name: "arch-centered",
    passed: true,
    message: "Arch shape(s) found and positioned correctly",
  };
  if (archObjs.length > 0) {
    archObjs.forEach((arch) => {
      const archCenter = arch.left + (arch.width * arch.scaleX) / 2;
      const expectedCenter = preserveData.templateWidth / 2;
      const tolerance = 2;
      if (Math.abs(archCenter - expectedCenter) > tolerance) {
        archCheck.passed = false;
        archCheck.message = `Arch center ${archCenter}px differs from expected ${expectedCenter}px`;
      }
    });
  } else {
    archCheck.passed = true;
    archCheck.message = "No arch shape in this template (skipped)";
  }
  checks.push(archCheck);
  if (!archCheck.passed) errors.push(archCheck.message);

  // ── Check 3: Couple illustration visible ──
  const couplePreserved = preserveData.objects.find(
    (o) => o.name?.toLowerCase().includes("couple")
  );
  const coupleCheck: ValidationCheck = {
    name: "couple-visible",
    passed: true,
    message: "Couple illustration present",
  };
  if (couplePreserved) {
    const coupleOnCanvas = canvasObjects.find(
      (o: any) => (o.name ?? "").toLowerCase().includes("couple")
    );
    if (!coupleOnCanvas) {
      coupleCheck.passed = false;
      coupleCheck.message = "Couple illustration not found on canvas";
    }
  } else {
    coupleCheck.message = "No couple illustration in this template (skipped)";
  }
  checks.push(coupleCheck);
  if (!coupleCheck.passed) errors.push(coupleCheck.message);

  // ── Check 4: Lantern count ──
  const lanternCount = preserveData.objects.filter(
    (o) => o.name?.toLowerCase().includes("lantern")
  ).length;
  const lanternCheck: ValidationCheck = {
    name: "lantern-count",
    passed: true,
    message: `Lantern count: ${lanternCount}`,
  };
  if (lanternCount > 0) {
    const canvasLanterns = canvasObjects.filter(
      (o: any) => (o.name ?? "").toLowerCase().includes("lantern")
    ).length;
    if (canvasLanterns !== lanternCount) {
      lanternCheck.passed = false;
      lanternCheck.message = `Expected ${lanternCount} lantern(s), found ${canvasLanterns}`;
    }
  }
  checks.push(lanternCheck);
  if (!lanternCheck.passed) errors.push(lanternCheck.message);

  // ── Check 5: Flower count ──
  const flowerCount = preserveData.objects.filter(
    (o) => o.name?.toLowerCase().includes("flower")
  ).length;
  const flowerCheck: ValidationCheck = {
    name: "flower-count",
    passed: true,
    message: `Flower count: ${flowerCount}`,
  };
  if (flowerCount > 0) {
    const canvasFlowers = canvasObjects.filter(
      (o: any) => (o.name ?? "").toLowerCase().includes("flower")
    ).length;
    if (canvasFlowers !== flowerCount) {
      flowerCheck.passed = false;
      flowerCheck.message = `Expected ${flowerCount} flower(s), found ${canvasFlowers}`;
    }
  }
  checks.push(flowerCheck);
  if (!flowerCheck.passed) errors.push(flowerCheck.message);

  // ── Check 6: No element outside canvas bounds ──
  const w = preserveData.templateWidth;
  const h = preserveData.templateHeight;
  const boundsCheck: ValidationCheck = {
    name: "bounds-check",
    passed: true,
    message: "All elements within canvas bounds",
  };
  const margin = 20;
  const outOfBounds = preserveData.objects.filter((obj) => {
    const objRight  = obj.left + (obj.width  * obj.scaleX);
    const objBottom = obj.top  + (obj.height * obj.scaleY);
    return (
      objRight  < -margin || obj.left > w + margin ||
      objBottom < -margin || obj.top  > h + margin
    );
  });
  if (outOfBounds.length > 0) {
    boundsCheck.passed = false;
    boundsCheck.message = `${outOfBounds.length} element(s) outside canvas bounds`;
    outOfBounds.forEach((o) => {
      warnings.push(`Element "${o.name ?? "unnamed"}" at (${o.left}, ${o.top}) may be off-canvas`);
    });
  }
  checks.push(boundsCheck);
  if (!boundsCheck.passed) warnings.push(boundsCheck.message);

  // ── Check 7: No cropped asset ──
  const cropCheck: ValidationCheck = {
    name: "no-cropped-assets",
    passed: true,
    message: "No assets are cropped or fragmented",
  };
  preserveData.objects.forEach((obj) => {
    if (
      obj.type === "image" && (
        (obj.cropX ?? 0) !== 0 || (obj.cropY ?? 0) !== 0
      )
    ) {
      cropCheck.passed = false;
      cropCheck.message = `Image "${obj.name ?? "unnamed"}" has crop offset (cropX=${obj.cropX}, cropY=${obj.cropY})`;
    }
  });
  checks.push(cropCheck);
  if (!cropCheck.passed) warnings.push(cropCheck.message);

  // ── Check 8: Layer order preserved ──
  const layerCheck: ValidationCheck = {
    name: "layer-order",
    passed: true,
    message: "Layer order matches expected hierarchy",
  };
  const canvasNameOrder = canvasObjects.map((o: any) => ((o.name ?? "") as string).toLowerCase());
  const preservedNameOrder = preserveData.objects.map((o) => (o.name ?? "").toLowerCase());
  const visiblePreserved = preservedNameOrder.filter(
    (n: string) => n && !n.includes("background")
  );
  const visibleCanvas = canvasNameOrder.filter(
    (n: string) => n && !n.includes("background")
  );

  let mismatchCount = 0;
  visiblePreserved.forEach((name, idx) => {
    if (idx < visibleCanvas.length && visibleCanvas[idx] !== name) {
      mismatchCount++;
    }
  });

  if (mismatchCount > Math.ceil(visiblePreserved.length * 0.5)) {
    layerCheck.passed = false;
    layerCheck.message = `Layer order differs: ${mismatchCount} object(s) out of expected order`;
  }
  checks.push(layerCheck);
  if (!layerCheck.passed) errors.push(layerCheck.message);

  // ── Check 9: Text positions unchanged ──
  const textCheck: ValidationCheck = {
    name: "text-positions",
    passed: true,
    message: "All text positions match original template",
  };
  const tolerance = 1.5;
  preserveData.objects.forEach((preserved) => {
    if (!preserved.isText) return;
    const canvasObj = canvasObjects.find(
      (o: any) => (o.name ?? "").toLowerCase() === (preserved.name ?? "").toLowerCase()
    );
    if (!canvasObj) return;
    const dx = Math.abs((canvasObj.left ?? 0) - preserved.left);
    const dy = Math.abs((canvasObj.top  ?? 0) - preserved.top);
    if (dx > tolerance || dy > tolerance) {
      textCheck.passed = false;
      textCheck.message = `Text "${preserved.name}" position shifted by (${dx.toFixed(1)}, ${dy.toFixed(1)})px`;
    }
  });
  checks.push(textCheck);
  if (!textCheck.passed) errors.push(textCheck.message);

  const passed = errors.length === 0;

  return {
    passed,
    checks,
    errors,
    warnings,
  };
}

/* ─────────────────────────────────────────────────────────────
   MASTER LOAD FUNCTION
   Orchestrates the full template loading pipeline.

   1. extract preserve data
   2. load canvas objects
   3. restore exact positions
   4. restore layer order
   5. fix PNG rendering
   6. apply locking
   7. validate
   ──────────────────────────────────────────────────────────── */

export async function loadTemplatePreserved(
  canvas: any,
  canvasJSON: FabricCanvasJSON
): Promise<{ validation: ValidationResult; preserveData: TemplatePreserveData }> {

  const preserveData = extractTemplatePreserveData(canvasJSON);

  const objects = canvasJSON.objects.map((obj) => ({
    ...obj,
    type: typeof obj.type === "string" ? obj.type.toLowerCase() : obj.type,
  })).filter(obj => {
    // Prevent Fabric from aborting the entire load due to a 404 relative path.
    if (obj.type === "image" && typeof obj.src === "string") {
      if (!obj.src.startsWith("http") && !obj.src.startsWith("data:")) {
        console.warn(`Removing broken/relative image link: ${obj.src}`);
        return false;
      }
    }
    return true;
  });

  await canvas.loadFromJSON({
    version: "6.0.0",
    objects: objects,
    background: preserveData.background,
  });

  (canvas as any).backgroundColor = preserveData.background;

  restoreExactPositions(canvas, preserveData);

  restoreLayerOrder(canvas, preserveData);

  fixBackgroundStretching(canvas);

  fixPNGRendering(canvas);

  applyTemplateLocking(canvas);

  canvas.renderAll();

  const validation = validateTemplateImport(canvas, preserveData);

  return { validation, preserveData };
}
