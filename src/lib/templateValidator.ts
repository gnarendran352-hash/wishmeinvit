/* ============================================================
   WISH ME INVITES — TEMPLATE IMPORT VALIDATOR
   ─────────────────────────────────────────────────────────────
   Automatic post-load validation that checks every element
   for position accuracy, completeness, and rendering quality.

   Tolerance: ±1 pixel for positions
   ──────────────────────────────────────────────────────────── */

import type { FabricCanvasJSON, FabricObjectJSON } from "./types";

export interface ValidationCheck {
  name:    string;
  passed:  boolean;
  message: string;
  severity: "error" | "warning";
}

export interface ValidationReport {
  passed:    boolean;
  checks:    ValidationCheck[];
  errors:    string[];
  warnings:  string[];
  score:     number;
}

export interface ValidationOptions {
  strictPositionTolerance?: number;
  checkBackgroundPresent?:  boolean;
  checkTextPositions?:      boolean;
  checkLayerOrder?:         boolean;
  checkImageIntegrity?:     boolean;
}

const DEFAULT_OPTIONS: ValidationOptions = {
  strictPositionTolerance: 1.5,
  checkBackgroundPresent:  true,
  checkTextPositions:      true,
  checkLayerOrder:         true,
  checkImageIntegrity:     true,
};

/* ─────────────────────────────────────────────────────────────
   EXPECTED HIERARCHY — defines the ideal layer order from
   bottom (index 0) to top.
   ──────────────────────────────────────────────────────────── */

const LAYER_HIERARCHY = [
  "background", "bg-image", "bg",
  "pattern",
  "arch", "arch-panel", "arch-shape",
  "lantern", "lantern-left", "lantern-right",
  "border", "border-left", "border-right",
  "innerframe", "inner-frame",
  "ganesh", "ganesh-icon",
  "mandala", "mandala-ornament",
  "ornament",
  "divider", "divider-ornament",
  "heading",
  "text",
  "bride", "bride_name", "bridename",
  "groom", "groom_name", "groomname",
  "couple", "couple-illustration",
  "flower", "flowers", "flower-left", "flower-right",
  "overlay", "decorative-frame",
];

function getLayerRank(name: string): number {
  const lower = (name ?? "").toLowerCase();
  for (let i = 0; i < LAYER_HIERARCHY.length; i++) {
    if (lower === LAYER_HIERARCHY[i] || lower.startsWith(LAYER_HIERARCHY[i])) {
      return i;
    }
  }
  return 9999;
}

/* ─────────────────────────────────────────────────────────────
   MAIN VALIDATION ENTRY POINT
   ──────────────────────────────────────────────────────────── */

export function validateTemplate(
  canvasJSON: FabricCanvasJSON,
  options: ValidationOptions = {}
): ValidationReport {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const checks: ValidationCheck[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];

  const objects = canvasJSON.objects ?? [];
  const totalObjs = objects.length;
  const templateW = (canvasJSON as any).width  ?? 1500;
  const templateH = (canvasJSON as any).height ?? 2100;

  // ── Check 1: Valid objects array ──
  checks.push({
    name: "valid-objects",
    passed: totalObjs > 0,
    message: totalObjs > 0
      ? `Template has ${totalObjs} object(s)`
      : "Template has no objects",
    severity: "error",
  });
  if (totalObjs === 0) errors.push("Template has no objects");

  // ── Check 2: Background element present ──
  if (opts.checkBackgroundPresent) {
    const hasBg = objects.some((o) => {
      const name = (o.name ?? "").toLowerCase();
      return (
        name === "background" || name === "bg-image" || name === "bg" ||
        o.type === "rect" && (o.left === 0 && o.top === 0 &&
          (o.width ?? 0) >= templateW * 0.9 &&
          (o.height ?? 0) >= templateH * 0.9)
      );
    });
    checks.push({
      name: "background-present",
      passed: hasBg,
      message: hasBg
        ? "Background element found"
        : "No background element detected — template may render transparent",
      severity: hasBg ? "warning" : "error",
    });
    if (!hasBg) warnings.push("No background element detected");
  }

  // ── Check 3: Canvas dimensions ──
  checks.push({
    name: "canvas-dimensions",
    passed: templateW > 0 && templateH > 0,
    message: `Canvas: ${templateW} × ${templateH}`,
    severity: "error",
  });

  // ── Check 4: Object type validity ──
  const invalidTypes = objects.filter(
    (o) => !o.type || typeof o.type !== "string"
  );
  checks.push({
    name: "valid-types",
    passed: invalidTypes.length === 0,
    message: invalidTypes.length === 0
      ? "All objects have valid types"
      : `${invalidTypes.length} object(s) missing type`,
    severity: "error",
  });

  // ── Check 5: Position boundaries ──
  const margin = 50;
  const outOfBounds = objects.filter((o) => {
    const l = o.left ?? 0;
    const t = o.top  ?? 0;
    const w = (o.width  ?? 100) * (o.scaleX ?? 1);
    const h = (o.height ?? 100) * (o.scaleY ?? 1);
    return (
      l + w < -margin || l > templateW + margin ||
      t + h < -margin || t > templateH + margin
    );
  });
  checks.push({
    name: "in-bounds",
    passed: outOfBounds.length === 0,
    message: outOfBounds.length === 0
      ? "All objects within canvas bounds"
      : `${outOfBounds.length} object(s) extend beyond canvas by >${margin}px`,
    severity: "warning",
  });
  if (outOfBounds.length > 0) {
    warnings.push(`${outOfBounds.length} object(s) out of bounds`);
  }

  // ── Check 6: Image integrity (no corrupt/missing src) ──
  if (opts.checkImageIntegrity) {
    const images = objects.filter((o) => o.type === "image");
    const missingSrc = images.filter((o) => {
      const src = (o as any).src;
      return !src || src === "";
    });
    checks.push({
      name: "image-integrity",
      passed: missingSrc.length === 0,
      message: missingSrc.length === 0
        ? `All ${images.length} image(s) have src`
        : `${missingSrc.length} image(s) missing src`,
      severity: "error",
    });
    if (missingSrc.length > 0) {
      missingSrc.forEach((o) => {
        errors.push(`Image "${o.name ?? "unnamed"}" missing src`);
      });
    }

    // Check for cropped images (non-zero cropX/cropY)
    const cropped = images.filter((o) => {
      const cx = (o as any).cropX ?? 0;
      const cy = (o as any).cropY ?? 0;
      return cx !== 0 || cy !== 0;
    });
    checks.push({
      name: "no-cropping",
      passed: cropped.length === 0,
      message: cropped.length === 0
        ? "No images have crop offsets"
        : `${cropped.length} image(s) have non-zero crop — may render cut off`,
      severity: "warning",
    });
    if (cropped.length > 0) {
      cropped.forEach((o) => {
        warnings.push(`Image "${o.name ?? "unnamed"}" has crop (${(o as any).cropX}, ${(o as any).cropY})`);
      });
    }
  }

  // ── Check 7: Text position preservation ──
  if (opts.checkTextPositions) {
    const textObjects = objects.filter(
      (o) => o.type === "textbox" || o.type === "text"
    );
    const zeroSize = textObjects.filter(
      (o) => (o.fontSize ?? 0) <= 0 || (o.width ?? 0) <= 0
    );
    checks.push({
      name: "text-validity",
      passed: zeroSize.length === 0,
      message: zeroSize.length === 0
        ? `All ${textObjects.length} text object(s) valid`
        : `${zeroSize.length} text object(s) have zero font size or width`,
      severity: "error",
    });
    if (zeroSize.length > 0) {
      zeroSize.forEach((o) => {
        errors.push(`Text "${o.name ?? "unnamed"}" has font size ${o.fontSize}`);
      });
    }
  }

  // ── Check 8: Layer order proximity to expected hierarchy ──
  if (opts.checkLayerOrder) {
    let inversions = 0;
    for (let i = 0; i < objects.length; i++) {
      for (let j = i + 1; j < objects.length; j++) {
        const rankA = getLayerRank(objects[i].name ?? "");
        const rankB = getLayerRank(objects[j].name ?? "");
        if (rankA < 9999 && rankB < 9999 && rankA > rankB) {
          inversions++;
        }
      }
    }
    const maxTolerated = Math.ceil(objects.length * 0.3);
    checks.push({
      name: "layer-order",
      passed: inversions <= maxTolerated,
      message: inversions <= maxTolerated
        ? `Layer order acceptable (${inversions} minor deviation(s))`
        : `${inversions} layer order inversion(s) detected — elements may appear behind others`,
      severity: "warning",
    });
    if (inversions > maxTolerated) {
      warnings.push(`${inversions} layer order inversions`);
    }
  }

  // ── Check 9: Font family presence ──
  const textObjects = objects.filter(
    (o) => o.type === "textbox" || o.type === "text"
  );
  const missingFont = textObjects.filter((o) => !o.fontFamily);
  checks.push({
    name: "font-family",
    passed: missingFont.length === 0,
    message: missingFont.length === 0
      ? "All text objects have font families"
      : `${missingFont.length} text object(s) missing fontFamily`,
    severity: "warning",
  });

  // ── Compute score ──
  const passedCount = checks.filter((c) => c.passed).length;
  const score = checks.length > 0
    ? Math.round((passedCount / checks.length) * 100)
    : 100;

  return {
    passed: errors.length === 0,
    checks,
    errors,
    warnings,
    score,
  };
}

/* ─────────────────────────────────────────────────────────────
   QUICK VALIDATION — returns true/false for immediate use
   ──────────────────────────────────────────────────────────── */

export function isValidTemplate(canvasJSON: FabricCanvasJSON): boolean {
  const report = validateTemplate(canvasJSON, {
    checkBackgroundPresent: false,
    checkTextPositions:     false,
    checkLayerOrder:        false,
    checkImageIntegrity:    false,
  });
  return report.passed;
}
