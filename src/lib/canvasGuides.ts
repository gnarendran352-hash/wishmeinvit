/**
 * canvasGuides.ts
 * Canva-style alignment guides, snapping, and dimension indicators for Fabric.js.
 * All rendering uses a separate HTML5 canvas overlay — never pollutes Fabric JSON.
 */

export interface Guide {
  type: "vertical" | "horizontal";
  /** position in native canvas px */
  position: number;
  start: number;
  end: number;
}

export interface SnapResult {
  deltaX: number;
  deltaY: number;
  guides: Guide[];
}

export interface ObjectBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
  centerX: number;
  centerY: number;
  width: number;
  height: number;
}

const SNAP_THRESHOLD = 6; // native px

// ─── Object bounds ────────────────────────────────────────────────────────────

export function getObjectBounds(obj: any): ObjectBounds {
  const width  = obj.getScaledWidth  ? obj.getScaledWidth()  : (obj.width  * (obj.scaleX ?? 1));
  const height = obj.getScaledHeight ? obj.getScaledHeight() : (obj.height * (obj.scaleY ?? 1));
  // Fabric.js origin is top-left by default
  const left = obj.left ?? 0;
  const top  = obj.top  ?? 0;
  return {
    left, top,
    right:   left + width,
    bottom:  top  + height,
    centerX: left + width  / 2,
    centerY: top  + height / 2,
    width, height,
  };
}

// ─── Snap & guide calculation ─────────────────────────────────────────────────

/**
 * Calculate snap deltas and guide lines for a moving/dragging object.
 * All coordinates are in native Fabric.js canvas space.
 */
export function calculateSnap(
  activeObj: any,
  allObjects: any[],
  canvasW: number,
  canvasH: number
): SnapResult {
  const bounds  = getObjectBounds(activeObj);
  const guides: Guide[] = [];
  let deltaX = 0, deltaY = 0;
  let snappedX = false, snappedY = false;

  const activeSnapsX = [bounds.left, bounds.centerX, bounds.right];
  const activeSnapsY = [bounds.top,  bounds.centerY, bounds.bottom];

  // ── Canvas snap targets ──
  const canvasTargetsX = [0, canvasW / 2, canvasW];
  const canvasTargetsY = [0, canvasH / 2, canvasH];

  for (const cx of canvasTargetsX) {
    if (snappedX) break;
    for (const ax of activeSnapsX) {
      if (Math.abs(ax - cx) < SNAP_THRESHOLD) {
        deltaX   = cx - ax;
        snappedX = true;
        guides.push({ type: "vertical",   position: cx, start: 0, end: canvasH });
        break;
      }
    }
  }
  for (const cy of canvasTargetsY) {
    if (snappedY) break;
    for (const ay of activeSnapsY) {
      if (Math.abs(ay - cy) < SNAP_THRESHOLD) {
        deltaY   = cy - ay;
        snappedY = true;
        guides.push({ type: "horizontal", position: cy, start: 0, end: canvasW });
        break;
      }
    }
  }

  // ── Object-to-object snap targets ──
  for (const obj of allObjects) {
    if (obj === activeObj) continue;
    const b   = getObjectBounds(obj);
    const objX = [b.left, b.centerX, b.right];
    const objY = [b.top,  b.centerY, b.bottom];

    if (!snappedX) {
      outer: for (const ox of objX) {
        for (const ax of activeSnapsX) {
          if (Math.abs(ax - ox) < SNAP_THRESHOLD) {
            deltaX   = ox - ax;
            snappedX = true;
            guides.push({
              type: "vertical", position: ox,
              start: Math.min(bounds.top,  b.top)    - 20,
              end:   Math.max(bounds.bottom, b.bottom) + 20,
            });
            break outer;
          }
        }
      }
    }

    if (!snappedY) {
      outer: for (const oy of objY) {
        for (const ay of activeSnapsY) {
          if (Math.abs(ay - oy) < SNAP_THRESHOLD) {
            deltaY   = oy - ay;
            snappedY = true;
            guides.push({
              type: "horizontal", position: oy,
              start: Math.min(bounds.left,  b.left)  - 20,
              end:   Math.max(bounds.right, b.right) + 20,
            });
            break outer;
          }
        }
      }
    }

    if (snappedX && snappedY) break;
  }

  return { deltaX, deltaY, guides };
}

// ─── Rotation snapping ────────────────────────────────────────────────────────

/** Snap rotation angle to nearest multiple of snapDeg (default 15°) */
export function snapAngle(angle: number, snapDeg = 15): number {
  const snapped = Math.round(angle / snapDeg) * snapDeg;
  return Math.abs(snapped - angle) < snapDeg / 2.5 ? snapped : angle;
}

// ─── Canvas overlay drawing ───────────────────────────────────────────────────

const GUIDE_COLOR  = "#00C4FF";
const GUIDE_DASH   = [5, 5];
const GUIDE_WIDTH  = 1.5;

/**
 * Draw alignment guides on the overlay canvas.
 * scale = editorScale * (zoom/100)  →  converts native → display px
 */
export function drawGuides(
  ctx: CanvasRenderingContext2D,
  guides: Guide[],
  scale: number
) {
  ctx.save();
  ctx.strokeStyle    = GUIDE_COLOR;
  ctx.lineWidth      = GUIDE_WIDTH;
  ctx.setLineDash(GUIDE_DASH);
  ctx.globalAlpha    = 0.85;
  ctx.lineCap        = "round";

  for (const g of guides) {
    ctx.beginPath();
    if (g.type === "vertical") {
      const x = g.position * scale;
      ctx.moveTo(x, Math.max(0, g.start * scale));
      ctx.lineTo(x, g.end * scale);
    } else {
      const y = g.position * scale;
      ctx.moveTo(Math.max(0, g.start * scale), y);
      ctx.lineTo(g.end * scale, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Clear the entire guide overlay */
export function clearGuides(ctx: CanvasRenderingContext2D) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

/**
 * Draw the safe-area margin box.
 * Call once after canvas resize or zoom change.
 */
export function drawSafeArea(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  scale: number,
  margin = 40
) {
  ctx.save();
  ctx.strokeStyle = "rgba(255,180,0,0.55)";
  ctx.lineWidth   = 1;
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(
    margin * scale,
    margin * scale,
    (canvasW - margin * 2) * scale,
    (canvasH - margin * 2) * scale
  );
  ctx.restore();
}

// ─── Distance indicator drawing ───────────────────────────────────────────────

/** Draw spacing arrows between two objects (Canva-style) */
export function drawDistances(
  ctx: CanvasRenderingContext2D,
  activeObj: any,
  nearObj: any,
  scale: number
) {
  const a = getObjectBounds(activeObj);
  const b = getObjectBounds(nearObj);

  // Horizontal gap (if they are side by side)
  const hGap = b.left - a.right;
  if (hGap > 0 && hGap < 300) {
    const midY = ((a.top + a.bottom) / 2) * scale;
    const x1   = a.right  * scale;
    const x2   = b.left   * scale;
    ctx.save();
    ctx.strokeStyle = "#FF6B6B";
    ctx.fillStyle   = "#FF6B6B";
    ctx.lineWidth   = 1;
    ctx.setLineDash([]);
    // Line
    ctx.beginPath(); ctx.moveTo(x1, midY); ctx.lineTo(x2, midY); ctx.stroke();
    // Arrow heads
    ctx.beginPath(); ctx.moveTo(x1 + 6, midY - 4); ctx.lineTo(x1, midY); ctx.lineTo(x1 + 6, midY + 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x2 - 6, midY - 4); ctx.lineTo(x2, midY); ctx.lineTo(x2 - 6, midY + 4); ctx.stroke();
    // Label
    const label = `${Math.round(hGap)}`;
    ctx.font = "bold 11px system-ui";
    const tw = ctx.measureText(label).width;
    const lx = (x1 + x2) / 2 - tw / 2 - 4;
    ctx.fillStyle = "#111"; ctx.fillRect(lx - 2, midY - 10, tw + 12, 18);
    ctx.fillStyle = "#fff"; ctx.fillText(label, lx + 2, midY + 3);
    ctx.restore();
  }

  // Vertical gap
  const vGap = b.top - a.bottom;
  if (vGap > 0 && vGap < 300) {
    const midX = ((a.left + a.right) / 2) * scale;
    const y1   = a.bottom * scale;
    const y2   = b.top    * scale;
    ctx.save();
    ctx.strokeStyle = "#FF6B6B";
    ctx.fillStyle   = "#FF6B6B";
    ctx.lineWidth   = 1;
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(midX, y1); ctx.lineTo(midX, y2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(midX - 4, y1 + 6); ctx.lineTo(midX, y1); ctx.lineTo(midX + 4, y1 + 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(midX - 4, y2 - 6); ctx.lineTo(midX, y2); ctx.lineTo(midX + 4, y2 - 6); ctx.stroke();
    const label = `${Math.round(vGap)}`;
    ctx.font = "bold 11px system-ui";
    const tw = ctx.measureText(label).width;
    const ly = (y1 + y2) / 2 - 9;
    ctx.fillStyle = "#111"; ctx.fillRect(midX - tw / 2 - 6, ly, tw + 12, 18);
    ctx.fillStyle = "#fff"; ctx.fillText(label, midX - tw / 2, ly + 13);
    ctx.restore();
  }
}
