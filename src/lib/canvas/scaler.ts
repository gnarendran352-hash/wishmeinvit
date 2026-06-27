/* ========================================
   CANVAS COORDINATE SYSTEM
   Fixed 1500×2100 design space.
   Scale is applied via CSS transform only — never stored.
   ======================================== */

export const BASE_W = 1500;
export const BASE_H = 2100;
export const BASE_ASPECT = BASE_H / BASE_W; // 1.4

/**
 * Calculate the CSS scale factor to fit BASE_W × BASE_H
 * into the available display area.
 */
export function getCanvasScale(
  availableW: number,
  availableH: number,
  padding = 0.97
): number {
  return Math.min(availableH / BASE_H, availableW / BASE_W) * padding;
}

/**
 * Get the display pixel dimensions for a given scale.
 */
export function getDisplayDimensions(scale: number): { w: number; h: number } {
  return {
    w: Math.round(BASE_W * scale),
    h: Math.round(BASE_H * scale),
  };
}

/**
 * Convert a canvas JSON that was saved in display coordinates
 * back to 1500×2100 base coordinates.
 * Used for migrating old saved invitations.
 */
export function normalizeToBase(
  obj: Record<string, unknown>,
  savedW: number,
  savedH: number
): Record<string, unknown> {
  if (savedW === BASE_W && savedH === BASE_H) return obj; // Already normalized
  const sx = BASE_W / savedW;
  const sy = BASE_H / savedH;
  const result = { ...obj };
  if (typeof result.left     === "number") result.left     = result.left     * sx;
  if (typeof result.top      === "number") result.top      = result.top      * sy;
  if (typeof result.width    === "number") result.width    = result.width    * sx;
  if (typeof result.height   === "number") result.height   = result.height   * sy;
  if (typeof result.fontSize === "number") result.fontSize = result.fontSize * sx;
  if (typeof result.scaleX   === "number") result.scaleX   = result.scaleX   * sx;
  if (typeof result.scaleY   === "number") result.scaleY   = result.scaleY   * sy;
  return result;
}
