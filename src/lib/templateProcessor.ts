/**
 * WeddingCraft - Template JSON Processor
 * Handles: Fabric.js JSON, PowerPoint text-extraction JSON, ZIP packages
 * Features: font mapping, image compression, wedding field detection
 */

// --- Font map: Microsoft/system + Canva variant names -> Google Fonts ---
export const FONT_MAP: Record<string, string> = {
  // Microsoft / system fonts
  "Calibri": "Inter", "Calibri Light": "Inter", "Calibri (Body)": "Inter",
  "Cambria": "Playfair Display", "Cambria (Headings)": "Playfair Display",
  "Times New Roman": "Cormorant Garamond", "Times": "Cormorant Garamond",
  "Palatino": "Cormorant Garamond", "Palatino Linotype": "Cormorant Garamond",
  "Book Antiqua": "Cormorant Garamond", "Garamond": "Cormorant Garamond",
  "Arial": "Inter", "Arial Bold": "Inter", "Arial Narrow": "Inter",
  "Helvetica": "Inter", "Helvetica Neue": "Inter",
  "Tahoma": "Poppins", "Verdana": "Poppins", "Trebuchet MS": "Poppins",
  "Franklin Gothic": "Montserrat", "Century Gothic": "Montserrat", "Gill Sans": "Montserrat",
  "Comic Sans MS": "Dancing Script", "Papyrus": "Cinzel", "Impact": "Oswald",
  "Script MT Bold": "Great Vibes", "Brush Script MT": "Great Vibes",
  "Lucida Handwriting": "Dancing Script", "Vladimir Script": "Sacramento",
  "Courier New": "Roboto Mono", "Courier": "Roboto Mono", "Consolas": "Roboto Mono",
  // Canva hyphenated font names (base name without suffix)
  "CormorantGaramond": "Cormorant Garamond",
  "PlayfairDisplay": "Playfair Display",
  "GreatVibes": "Great Vibes",
  "DancingScript": "Dancing Script",
  "AbhayaLibre": "Abhaya Libre",
  "NotoSerifDevanagari": "Noto Serif Devanagari",
  "NotoSansDevanagari": "Noto Sans Devanagari",
  "InknutAntiqua": "Inknut Antiqua",
  "YesevaOne": "Yeseva One",
  "LibreBaskerville": "Libre Baskerville",
  "CrimsonText": "Crimson Text",
  "EBGaramond": "EB Garamond",
  "GoudyBookletter": "Goudy Bookletter 1911",
  "IMFellEnglish": "IM Fell English",
  // Wedding/Indian script font variants from PPTX (Canva/external designs)
  "Lora": "Lora",
  "Lora Italics": "Lora",
  "Lora Bold": "Lora",
  "Lora Bold Italics": "Lora",
  "Prata": "Prata",
  "Playfair Display": "Playfair Display",
  "Playfair Display Bold": "Playfair Display",
  "Playfair Display Bold Italics": "Playfair Display",
  "Playfair Display Italics": "Playfair Display",
  "Great Vibes": "Great Vibes",
  "Cormorant Garamond": "Cormorant Garamond",
  "Cinzel": "Cinzel",
  "Cinzel Decorative": "Cinzel Decorative",
  "Montserrat": "Montserrat",
  "Noto Serif": "Noto Serif",
  "Noto Sans": "Noto Sans",
  "Josefin Sans": "Josefin Sans",
  "Josefin Slab": "Josefin Slab",
  "Raleway": "Raleway",
  "Quattrocento": "Quattrocento",
  "Italiana": "Italiana",
  "Tangerine": "Tangerine",
  "Sacramento": "Sacramento",
  "Alex Brush": "Alex Brush",
  "Pinyon Script": "Pinyon Script",
  // Persian / Arabic decorative fonts used in Canva PPTX templates
  "XB Niloofar": "Cormorant Garamond",
  "XB Niloofar Bold": "Cormorant Garamond",
  "XB Niloofar Italics": "Cormorant Garamond",
  "XB Yas": "Cinzel",
  "XB Yas Bold": "Cinzel",
  "New Icon Script": "Great Vibes",
  // Other decorative/display fonts
  "Yana": "Cormorant Garamond",
  "Cormorant": "Cormorant Garamond",
  "Oranienbaum": "Playfair Display",
  "Bodoni MT": "Playfair Display",
  "Bodoni 72": "Playfair Display",
  "Didot": "Playfair Display",
  "Optima": "Josefin Sans",
  "Trajan Pro": "Cinzel",
  "ITC Garamond": "Cormorant Garamond",
  "Baskerville": "Libre Baskerville",
  "Baskerville Old Face": "Libre Baskerville",
};


export function mapFont(font: string): string {
  return FONT_MAP[font] ?? font;
}

/**
 * normalizePptxFont — Resolves Canva / PPTX font names to Google Font names.
 * Handles:
 *   - Hyphenated variants: "CormorantGaramond-LightItalic" → "Cormorant Garamond"
 *   - CamelCase names:     "PlayfairDisplay"               → "Playfair Display"
 *   - Theme refs:          "+mj-lt" / "+mn-lt"             → kept as-is (resolved later)
 *   - Direct map entries:  "Calibri"                       → "Inter"
 */
export function normalizePptxFont(
  raw: string,
  themeHeading = "Cormorant Garamond",
  themeBody    = "Playfair Display",
): string {
  if (!raw) return themeBody;
  // Theme font references
  if (raw === "+mj-lt") return themeHeading;
  if (raw === "+mn-lt") return themeBody;
  if (raw.startsWith("+")) return themeBody;

  // Strip common style suffixes added by Canva/Adobe
  // Handles: "CormorantGaramond-LightItalic", "Lora Bold Italics", "Playfair Display Bold Italics"
  const SUFFIX_RE = /[\s-](?:Extra\s?Light|Thin|Light|Regular|Medium|Semi\s?Bold|Bold|Extra\s?Bold|Black|Heavy)(?:[\s-]Italics?)?$|[\s-]Italics?$|-(?:ExtraLight|Thin|Light|Regular|Medium|SemiBold|Bold|ExtraBold|Black|Heavy)(?:Italic)?$|Italic$/i;
  const stripped = raw.replace(SUFFIX_RE, "").trim();

  // Try: original → stripped → CamelCase-spaced version
  const camelSpaced = (s: string) => s.replace(/([a-z])([A-Z])/g, "$1 $2");

  return (
    (FONT_MAP[raw]
    ?? FONT_MAP[stripped]
    ?? FONT_MAP[camelSpaced(stripped)]
    ?? camelSpaced(stripped))
    || raw
  );
}

// --- Types ---
export interface ProcessResult {
  json: Record<string, unknown>;
  warnings: string[];
  errors: string[];
  textCount: number;
  imageCount: number;
  shapeCount: number;
  fontsFixed: string[];
  imagesCompressed: number;
  converted?: boolean;
  weddingFields?: WeddingField[];
  templateName?: string;
}

export interface WeddingField {
  key: string;
  label: string;
  value: string;
  objectIndex: number;
}

// --- SVG helper: encode SVG string to data URL (browser-safe) ---
function svgToDataUrl(svg: string): string {
  try {
    return "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
  } catch {
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
}

// Pre-built decorative SVG assets for converted slides templates
const SVG_FLORAL_DIVIDER = svgToDataUrl(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 60">' +
  '<line x1="20" y1="30" x2="380" y2="30" stroke="#D4AF37" stroke-width="2" opacity="0.65"/>' +
  '<polygon points="450,12 428,30 450,48 472,30" fill="#D4AF37" opacity="0.85"/>' +
  '<circle cx="450" cy="30" r="9" fill="#722F37"/>' +
  '<circle cx="450" cy="30" r="4" fill="#F5DEB3"/>' +
  '<circle cx="395" cy="30" r="5" fill="#D4AF37" opacity="0.75"/>' +
  '<circle cx="505" cy="30" r="5" fill="#D4AF37" opacity="0.75"/>' +
  '<circle cx="410" cy="30" r="3" fill="#D4AF37" opacity="0.5"/>' +
  '<circle cx="490" cy="30" r="3" fill="#D4AF37" opacity="0.5"/>' +
  '<line x1="520" y1="30" x2="880" y2="30" stroke="#D4AF37" stroke-width="2" opacity="0.65"/>' +
  '</svg>'
);

const SVG_MANDALA_TOP = svgToDataUrl(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">' +
  '<g transform="translate(100,100)">' +
  '<circle r="85" fill="none" stroke="#D4AF37" stroke-width="1.5" opacity="0.35" stroke-dasharray="4 3"/>' +
  '<circle r="62" fill="none" stroke="#D4AF37" stroke-width="1" opacity="0.45"/>' +
  '<circle r="38" fill="#D4AF37" opacity="0.12"/>' +
  '<circle r="14" fill="#722F37" opacity="0.85"/>' +
  '<circle r="6" fill="#F5DEB3"/>' +
  '<ellipse rx="10" ry="28" transform="translate(0,-62) rotate(0)" fill="#D4AF37" opacity="0.55"/>' +
  '<ellipse rx="10" ry="28" transform="translate(44,-44) rotate(45)" fill="#D4AF37" opacity="0.55"/>' +
  '<ellipse rx="10" ry="28" transform="translate(62,0) rotate(90)" fill="#D4AF37" opacity="0.55"/>' +
  '<ellipse rx="10" ry="28" transform="translate(44,44) rotate(135)" fill="#D4AF37" opacity="0.55"/>' +
  '<ellipse rx="10" ry="28" transform="translate(0,62) rotate(180)" fill="#D4AF37" opacity="0.55"/>' +
  '<ellipse rx="10" ry="28" transform="translate(-44,44) rotate(225)" fill="#D4AF37" opacity="0.55"/>' +
  '<ellipse rx="10" ry="28" transform="translate(-62,0) rotate(270)" fill="#D4AF37" opacity="0.55"/>' +
  '<ellipse rx="10" ry="28" transform="translate(-44,-44) rotate(315)" fill="#D4AF37" opacity="0.55"/>' +
  '<circle r="5" transform="translate(0,-85)" fill="#D4AF37" opacity="0.8"/>' +
  '<circle r="5" transform="translate(60,-60)" fill="#D4AF37" opacity="0.8"/>' +
  '<circle r="5" transform="translate(85,0)" fill="#D4AF37" opacity="0.8"/>' +
  '<circle r="5" transform="translate(60,60)" fill="#D4AF37" opacity="0.8"/>' +
  '<circle r="5" transform="translate(0,85)" fill="#D4AF37" opacity="0.8"/>' +
  '<circle r="5" transform="translate(-60,60)" fill="#D4AF37" opacity="0.8"/>' +
  '<circle r="5" transform="translate(-85,0)" fill="#D4AF37" opacity="0.8"/>' +
  '<circle r="5" transform="translate(-60,-60)" fill="#D4AF37" opacity="0.8"/>' +
  '</g>' +
  '</svg>'
);

// --- Detect powerpoint_slides.json (Python text-extraction format) ---
function isSlidesFormat(json: Record<string, unknown>): boolean {
  return Array.isArray(json.slides) &&
    Array.isArray(((json.slides as unknown[])[0] as Record<string, unknown>)?.text_blocks);
}

// --- Convert powerpoint_slides.json -> Fabric.js canvas JSON ---
function convertSlidesFormat(raw: Record<string, unknown>): Record<string, unknown> {
  const slides = raw.slides as Array<{ text_blocks: Array<{ text: string; type: string }> }>;
  const blocks = slides[0]?.text_blocks ?? [];
  const W = 1500, H = 2100;
  const objects: Record<string, unknown>[] = [];

  const classified = blocks
    .map(b => b.text.trim())
    .filter(t => t.length > 0)
    .map(text => {
      if (text === "&" || text.toLowerCase() === "and") return { text, section: "ampersand" };
      if (/^20\d\d$/.test(text)) return { text, section: "year" };
      if (/^\d{1,2}$/.test(text)) return { text, section: "day_num" };
      if (/january|february|march|april|may|june|july|august|september|october|november|december/i.test(text))
        return { text, section: "month" };
      if (/monday|tuesday|wednesday|thursday|friday|saturday|sunday/i.test(text))
        return { text, section: "weekday" };
      if (/\d+\s*[ap]m|at\s+\d/i.test(text)) return { text, section: "time" };
      if (/mr\.|mrs\.|dr\.|shri|smt|mr |mrs /i.test(text) || text.includes("\n"))
        return { text, section: "parents" };
      if (/invite|cordially|wedding|daughter|son|marriage|join|presence/i.test(text))
        return { text, section: "formal" };
      if (/st\.|street|avenue|road|city|anywhere|\d{5}/i.test(text))
        return { text, section: "address" };
      if (text.split(" ").length <= 4 && text.length < 25)
        return { text, section: "name" };
      return { text, section: "body" };
    });

  const parentBlocks = classified.filter(c => c.section === "parents");
  const formalBlocks = classified.filter(c => c.section === "formal");
  const nameBlocks   = classified.filter(c => c.section === "name");
  const ampBlocks    = classified.filter(c => c.section === "ampersand");
  const dayNum       = classified.find(c  => c.section === "day_num");
  const month        = classified.find(c  => c.section === "month");
  const year         = classified.find(c  => c.section === "year");
  const weekday      = classified.find(c  => c.section === "weekday");
  const time         = classified.find(c  => c.section === "time");
  const address      = classified.find(c  => c.section === "address");
  const bodyBlocks   = classified.filter(c => c.section === "body");

  /* ══════════════════════════════════════
     DECORATIVE LAYER — no external URLs,
     pure Fabric.js rect/path objects
  ══════════════════════════════════════ */

  // Top header band
  objects.push({
    type: "rect", version: "6.0.0",
    left: 0, top: 0, width: W, height: 110,
    fill: "#722F37", selectable: true, evented: true,
    name: "header-band",
  });

  // Bottom footer band
  objects.push({
    type: "rect", version: "6.0.0",
    left: 0, top: H - 110, width: W, height: 110,
    fill: "#722F37", selectable: true, evented: true,
    name: "footer-band",
  });

  // Left gold border
  objects.push({
    type: "rect", version: "6.0.0",
    left: 44, top: 110, width: 4, height: H - 220,
    fill: "#D4AF37", opacity: 0.7, selectable: true, evented: true,
    name: "border-left",
  });

  // Right gold border
  objects.push({
    type: "rect", version: "6.0.0",
    left: W - 48, top: 110, width: 4, height: H - 220,
    fill: "#D4AF37", opacity: 0.7, selectable: true, evented: true,
    name: "border-right",
  });

  // Inner top accent line
  objects.push({
    type: "rect", version: "6.0.0",
    left: 70, top: 148, width: W - 140, height: 2,
    fill: "#D4AF37", opacity: 0.5, selectable: true, evented: true,
    name: "accent-top",
  });

  // Inner bottom accent line
  objects.push({
    type: "rect", version: "6.0.0",
    left: 70, top: H - 150, width: W - 140, height: 2,
    fill: "#D4AF37", opacity: 0.5, selectable: true, evented: true,
    name: "accent-bottom",
  });

  /* ══════════════════════════════════════
     TEXT LAYER — named for Smart Fields
  ══════════════════════════════════════ */

  // Header title
  objects.push({
    type: "textbox", version: "6.0.0",
    left: 80, top: 22, width: W - 160,
    text: "✦  WEDDING INVITATION  ✦",
    fontSize: 28, fontFamily: "Cinzel", fill: "#F5DEB3",
    fontWeight: "bold", textAlign: "center", charSpacing: 100,
    editable: true, selectable: true, evented: true,
    name: "heading",
  });

  // Mandala ornament just below header
  objects.push({
    type: "image", version: "6.0.0",
    left: W / 2 - 90, top: 150, width: 200, height: 200,
    scaleX: 0.9, scaleY: 0.9, opacity: 0.85,
    src: SVG_MANDALA_TOP,
    selectable: false, evented: false, hasControls: false,
    name: "mandala-ornament",
  });

  let y = 360; // Start content below mandala

  const push = (text: string, opts: Record<string, unknown>, name?: string) => {
    const lines = text.split("\n").length;
    const fs = (opts.fontSize as number) || 24;
    objects.push({
      type: "textbox", version: "6.0.0",
      left: 80, width: W - 160, textAlign: "center",
      editable: true, selectable: true, evented: true, lineHeight: 1.35,
      ...(name ? { name } : {}),
      ...opts, text, top: y,
    });
    y += Math.round(lines * fs * 1.5) + 28;
  };

  // Gold ornament textbox
  objects.push({
    type: "textbox", version: "6.0.0",
    left: 200, top: y, width: W - 400,
    text: "❧  ✦  ❧", fontSize: 22, fontFamily: "Cinzel", fill: "#D4AF37",
    textAlign: "center", editable: true, selectable: true, evented: true,
  });
  y += 70;

  parentBlocks.forEach((b, i) => push(b.text, {
    fontSize: 26, fontFamily: "Cormorant Garamond", fill: "#4E3560", fontStyle: "italic",
  }, i === 0 ? "parent_names" : undefined));

  formalBlocks.forEach((b, i) => push(b.text, {
    fontSize: 18, fontFamily: "Cormorant Garamond", fill: "#8A5D7B", fontStyle: "italic",
  }, i === 0 ? "invitation_text" : undefined));

  y += 20;

  if (nameBlocks.length >= 1) push(nameBlocks[0].text, {
    fontSize: 82, fontFamily: "Great Vibes", fill: "#A05C88", fontWeight: "normal",
  }, "bride_name");

  if (ampBlocks.length >= 1) push(ampBlocks[0].text, {
    fontSize: 64, fontFamily: "Great Vibes", fill: "#D4AF37", fontWeight: "normal",
  }, "ampersand");

  if (nameBlocks.length >= 2) push(nameBlocks[1].text, {
    fontSize: 82, fontFamily: "Great Vibes", fill: "#A05C88", fontWeight: "normal",
  }, "groom_name");

  nameBlocks.slice(2).forEach(b => push(b.text, {
    fontSize: 56, fontFamily: "Great Vibes", fill: "#722F37",
  }));

  y += 24;

  // Floral SVG divider between names and date
  objects.push({
    type: "image", version: "6.0.0",
    left: 90, top: y, width: 900, height: 60,
    scaleX: (W - 180) / 900, scaleY: 1,
    src: SVG_FLORAL_DIVIDER,
    selectable: false, evented: false, hasControls: false,
    name: "divider-ornament",
  });
  y += 80;

  // Date row — month / day / year as separate named fields
  if (month)  push(month.text.toUpperCase(),  { fontSize: 26, fontFamily: "Cinzel", fill: "#8A5D7B", charSpacing: 120 }, "month");
  if (dayNum) push(dayNum.text,               { fontSize: 100, fontFamily: "Cinzel", fill: "#4E3560", fontWeight: "bold" }, "date");
  if (year)   push(year.text,                 { fontSize: 36, fontFamily: "Cinzel", fill: "#8A5D7B", charSpacing: 80 }, "year");

  if (weekday) push(weekday.text.toUpperCase(), { fontSize: 18, fontFamily: "Cinzel", fill: "#AAAAAA", charSpacing: 160 }, "weekday");
  if (time)    push(time.text,                  { fontSize: 22, fontFamily: "Inter", fill: "#666666" }, "time");

  bodyBlocks.forEach(b => push(b.text, { fontSize: 20, fontFamily: "Playfair Display", fill: "#2C2C2C" }));
  if (address) push(address.text,               { fontSize: 16, fontFamily: "Inter", fill: "#999999" }, "address");

  // Footer ornament text
  objects.push({
    type: "textbox", version: "6.0.0",
    left: 80, top: H - 85, width: W - 160,
    text: "With Love & Blessings",
    fontSize: 22, fontFamily: "Great Vibes", fill: "#F5DEB3",
    textAlign: "center", editable: true, selectable: true, evented: true,
  });

  return { version: "6.0.0", width: W, height: H, background: "#FDF6EC", objects };
}

// --- Wedding field detection ---

export function detectWeddingFields(objects: Record<string, unknown>[]): WeddingField[] {
  const fields: WeddingField[] = [];
  const textObjs = objects.filter(o => o.type === "textbox" || o.type === "text");

  const patterns: Array<{ key: string; label: string; regex: RegExp }> = [
    { key: "parentsNames",     label: "Parents Names",        regex: /mr\.|mrs\.|dr\.|shri|smt|late\s/i },
    { key: "invitationText",   label: "Invitation Message",   regex: /invite|cordially|join|bless|presence|honour|honor/i },
    { key: "brideName",        label: "Bride Name",           regex: /^[A-Z][a-z]+ [A-Z][a-z]+$/ },
    { key: "ampersand",        label: "Ampersand",            regex: /^&$/ },
    { key: "groomName",        label: "Groom Name",           regex: /^[A-Z][a-z]+ [A-Z][a-z]+$/ },
    { key: "weddingDate",      label: "Wedding Date",         regex: /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\b.*\b20\d\d\b/i },
    { key: "weddingDay",       label: "Day of Week",          regex: /^(monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i },
    { key: "weddingTime",      label: "Time",                 regex: /\d+\s*[ap]m|at\s+\d/i },
    { key: "venue",            label: "Venue / Hall",         regex: /hall|garden|palace|hotel|resort|banquet|lawn|auditorium|venue|mandir|temple/i },
    { key: "address",          label: "Address",              regex: /st\.|street|road|avenue|nagar|colony|sector|block|\d{5,6}|anywhere/i },
  ];

  const usedKeys = new Set<string>();
  textObjs.forEach((obj, idx) => {
    const text = (obj.text as string || "").trim();
    if (!text || text.length < 2) return;
    for (const p of patterns) {
      if (!usedKeys.has(p.key) && p.regex.test(text)) {
        // bride/groom: only assign the first matching name to bride, second to groom
        if (p.key === "brideName" && usedKeys.has("brideName")) continue;
        if (p.key === "groomName" && !usedKeys.has("brideName")) continue;
        fields.push({ key: p.key, label: p.label, value: text, objectIndex: idx });
        usedKeys.add(p.key);
        break;
      }
    }
  });
  return fields;
}

// --- Compress base64 image ---
async function compressBase64(dataUrl: string, maxPx: number, quality: number): Promise<string> {
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      // ✅ Detect PNG (transparent images from PPTX) — do NOT fill white, preserve alpha channel.
      // JPEG images get a white fill (JPEG doesn't support transparency).
      const isPng = dataUrl.startsWith("data:image/png");
      if (!isPng) {
        ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(img, 0, 0, w, h);
      // PNG → PNG (preserves transparency); JPEG → JPEG (no transparency needed)
      if (isPng) {
        resolve(canvas.toDataURL("image/png"));
      } else {
        resolve(canvas.toDataURL("image/jpeg", quality));
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

/** Get the natural pixel dimensions of a data URL image */
function getImageNaturalSize(dataUrl: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload  = () => resolve({ w: img.naturalWidth  || img.width,  h: img.naturalHeight || img.height });
    img.onerror = () => resolve({ w: 0, h: 0 });
    img.src = dataUrl;
  });
}

// --- Process a single Fabric.js object ---
async function processObject(obj: Record<string, unknown>, fontsFixed: string[]): Promise<{ obj: Record<string, unknown>; compressed: boolean }> {
  const o = { ...obj };
  let compressed = false;

  // Preserve id field — used by Smart Fields panel for auto-detection
  if (o.id === undefined && o.name !== undefined) {
    // If no id, mirror name as id so both detection paths work
    // (don't overwrite existing id)
  }

  if (o.type === "textbox" || o.type === "text") {

    o.type = "textbox";
    if (o.selectable !== false) o.selectable = true;
    if (o.evented !== false) o.evented = true;
    o.editable = true;
    const rawFont = o.fontFamily as string | undefined;
    if (rawFont) {
      const mapped = mapFont(rawFont);
      if (mapped !== rawFont) { o.fontFamily = mapped; if (!fontsFixed.includes(rawFont)) fontsFixed.push(rawFont); }
    }
    if (typeof o.fontSize === "number") o.fontSize = Math.max(8, Math.min(300, o.fontSize));
  }

  if (o.type === "image") {
    const src = o.src as string | undefined;
    if (src && src.startsWith("data:")) {
      const sizeKB = Math.round(src.length * 0.75 / 1024);
      const isBg = o.name === "background" || o.name === "bg-image" || o.name === "bg" ||
                   ((o.left as number) <= 10 && (o.top as number) <= 10);
      if (sizeKB > (isBg ? 400 : 250)) {
        try {
          // Remember the OLD rendered coverage before compression
          const oldW  = (o.width  as number) || 1;
          const oldH  = (o.height as number) || 1;
          const oldSX = (o.scaleX as number) || 1;
          const oldSY = (o.scaleY as number) || 1;
          const coveredW = oldW * oldSX;   // pixels the image covers on canvas
          const coveredH = oldH * oldSY;

          // Compress — use 1500px max for bg (matches 1500×2100 canvas width)
          const compressedSrc = await compressBase64(src, isBg ? 1500 : 600, isBg ? 0.85 : 0.80);
          o.src = compressedSrc;

          // Get the NEW natural size of the compressed image
          const { w: newW, h: newH } = await getImageNaturalSize(compressedSrc);
          if (newW > 0 && newH > 0) {
            // Adjust width/height/scale so the image still covers the SAME area on canvas
            o.width  = newW;
            o.height = newH;
            o.scaleX = coveredW / newW;
            o.scaleY = coveredH / newH;
          }

          compressed = true;
        } catch { /* keep original */ }
      }
    }
    // Images in ZIP templates are selectable and editable
    // (bg-image locking is handled by the editor’s z-order enforcement)
    o.selectable  = true;
    o.evented     = true;
    o.hasControls = true;
  }

  return { obj: o, compressed };
}

// --- Main processor ---
export async function processTemplateJSON(raw: Record<string, unknown>): Promise<ProcessResult> {
  const warnings: string[] = [], errors: string[] = [], fontsFixed: string[] = [];
  let textCount = 0, imageCount = 0, shapeCount = 0, imagesCompressed = 0, converted = false;

  // Step 0: Auto-convert non-Fabric formats
  let json = raw;
  if (isSlidesFormat(raw)) {
    json = convertSlidesFormat(raw);
    converted = true;
    warnings.push("Detected PowerPoint text-extraction JSON - automatically converted to Fabric.js canvas layout.");
  }

  // Step 1: Validate / fill defaults
  if (!json.version) json = { version: "6.0.0", ...json };
  if (!json.width || !json.height) {
    warnings.push("Missing width/height - defaulting to 1500x2100 portrait.");
    json = { width: 1500, height: 2100, ...json };
  }
  if (!Array.isArray(json.objects)) {
    errors.push("Invalid JSON: missing 'objects' array. Upload a valid Fabric.js canvas JSON.");
    return { json, warnings, errors, textCount, imageCount, shapeCount, fontsFixed, imagesCompressed, converted };
  }
  if ((json.objects as unknown[]).length === 0)
    warnings.push("Canvas has no objects. The template will appear blank.");

  // Step 2: Process objects
  const processedObjects: Record<string, unknown>[] = [];
  for (const obj of (json.objects as Record<string, unknown>[])) {
    const { obj: processed, compressed } = await processObject(obj, fontsFixed);
    if (processed.type === "textbox") textCount++;
    if (processed.type === "image") { imageCount++; if (compressed) imagesCompressed++; }
    const SHAPE_TYPES = ["rect","circle","ellipse","triangle","path","line","polygon","polyline"];
    if (SHAPE_TYPES.includes(processed.type as string)) shapeCount++;
    processedObjects.push(processed);
  }

  // Step 3: Detect wedding fields
  const weddingFields = detectWeddingFields(processedObjects);

  return {
    json: { ...json, objects: processedObjects },
    warnings, errors, textCount, imageCount, shapeCount, fontsFixed, imagesCompressed, converted, weddingFields,
  };
}

// --- Canvas Rescaler ---
// Rescales ALL objects from the original canvas size → target canvas size

export function rescaleToCanvas(
  objects: Record<string, unknown>[],
  fromW: number,
  fromH: number,
  targetW: number = 1500,
  targetH: number = 2100
): Record<string, unknown>[] {
  if (fromW === targetW && fromH === targetH) return objects;

  // Scale that fits entire design into target by stretching independently (no margins)
  const sX = targetW / fromW;
  const sY = targetH / fromH;

  // For background images: fill the full canvas (cover mode)
  const bgScale   = Math.max(targetW / fromW, targetH / fromH);
  const bgOffsetX = (targetW - (fromW * bgScale)) / 2;
  const bgOffsetY = (targetH - (fromH * bgScale)) / 2;

  return objects.map(obj => {
    const o = { ...obj };
    const type = o.type as string;

    // Detect background image by explicit name OR by being a full-canvas image at origin
    const coveredW = (o.width  as number) * ((o.scaleX as number) || 1);
    const coveredH = (o.height as number) * ((o.scaleY as number) || 1);
    
    // Check if it's near the top-left and covers > 65% of the original canvas
    const isFullCanvas = (o.left as number || 0) <= 80 && 
                         (o.top as number || 0) <= 80 && 
                         coveredW >= fromW * 0.65 && 
                         coveredH >= fromH * 0.65;
                         
    const isBg = type === "image" && (
                 o.name === "background" || o.name === "bg-image" || o.name === "bg" || isFullCanvas
               );

    if (isBg) {
      // Background uses exact stretch-scale to fill the entire 1500x2100 canvas without clipping
      (o as any)._isStretchedBg = true;
      if (typeof o.width === "number") o.scaleX = Math.round((targetW / o.width) * 10000) / 10000;
      if (typeof o.height === "number") o.scaleY = Math.round((targetH / o.height) * 10000) / 10000;
      o.left = 0;
      o.top  = 0;
      return o;
    }

    // All other objects: stretch scale to perfectly match target canvas dimensions
    if (typeof o.left === "number") o.left = Math.round(o.left * sX * 100) / 100;
    if (typeof o.top  === "number") o.top  = Math.round(o.top  * sY * 100) / 100;

    if (type === "textbox" || type === "text") {
      if (typeof o.width       === "number") o.width       = Math.round(o.width       * sX);
      if (typeof o.height      === "number") o.height      = Math.round(o.height      * sY);
      // For text, we use Math.min for font size so it doesn't distort, but width stretches
      if (typeof o.fontSize    === "number") o.fontSize    = Math.round(o.fontSize    * Math.min(sX, sY) * 10) / 10;
      if (typeof o.charSpacing === "number") o.charSpacing = Math.round(o.charSpacing * Math.min(sX, sY) * 10) / 10;
    } else {
      o.scaleX = ((o.scaleX as number) ?? 1) * sX;
      o.scaleY = ((o.scaleY as number) ?? 1) * sY;
    }

    if (typeof o.strokeWidth === "number") o.strokeWidth = Math.round(o.strokeWidth * Math.min(sX, sY) * 100) / 100;

    return o;
  });
}

// --- ZIP Template Processor ---
export async function processZipTemplate(buffer: ArrayBuffer): Promise<ProcessResult> {
  const warnings: string[] = [], errors: string[] = [];

  try {
    const JSZip = (await import("jszip")).default;
    const zip = await JSZip.loadAsync(buffer);

    // Find template.json (root or nested)
    const allFiles = Object.keys(zip.files);
    const templateKey = allFiles.find(k => k.endsWith("template.json") && !zip.files[k].dir)
      ?? allFiles.find(k => k.endsWith(".json") && !zip.files[k].dir);

    if (!templateKey) {
      errors.push("ZIP does not contain a template.json file.");
      return { json: {}, warnings, errors, textCount: 0, imageCount: 0, shapeCount: 0, fontsFixed: [], imagesCompressed: 0 };
    }

    const templateText = await zip.files[templateKey].async("text");
    let raw: Record<string, unknown>;
    try { raw = JSON.parse(templateText); }
    catch { errors.push("template.json is not valid JSON."); return { json: {}, warnings, errors, textCount: 0, imageCount: 0, shapeCount: 0, fontsFixed: [], imagesCompressed: 0 }; }

    // Load and embed asset files
    const assetKeys = allFiles.filter(k =>
      !zip.files[k].dir &&
      k !== templateKey &&
      /\.(png|jpg|jpeg|gif|webp|svg)$/i.test(k)
    );

    const assetMap: Record<string, string> = {};
    for (const key of assetKeys) {
      const base64 = await zip.files[key].async("base64");
      const ext = key.split(".").pop()?.toLowerCase() ?? "png";
      const mime = /jpe?g/.test(ext) ? "image/jpeg" : ext === "gif" ? "image/gif" : ext === "webp" ? "image/webp" : "image/png";
      const dataUrl = `data:${mime};base64,${base64}`;
      
      // Map all suffix paths so that if the JSON references "assets/flower.png" 
      // or just "flower.png", it will correctly match the file inside the ZIP.
      const parts = key.split("/");
      for (let i = 0; i < parts.length; i++) {
        const suffixForward = parts.slice(i).join("/");
        assetMap[suffixForward] = dataUrl;
        
        // Also map the Windows backslash version just in case the JSON used backslashes
        const suffixBack = parts.slice(i).join("\\");
        if (suffixBack !== suffixForward) {
          assetMap[suffixBack] = dataUrl;
        }
      }
    }

    // Patch src references in JSON
    if (Object.keys(assetMap).length > 0) {
      let templateStr = JSON.stringify(raw);
      for (const [ref, dataUrl] of Object.entries(assetMap)) {
        templateStr = templateStr.replaceAll(JSON.stringify(ref), JSON.stringify(dataUrl));
      }
      raw = JSON.parse(templateStr);
      warnings.push(`ZIP: embedded ${assetKeys.length} asset(s) from assets folder.`);
    }

    // Try read meta.json for template name
    let templateName: string | undefined;
    const metaKey = allFiles.find(k => k.endsWith("meta.json") && !zip.files[k].dir);
    if (metaKey) {
      try {
        const meta = JSON.parse(await zip.files[metaKey].async("text")) as Record<string, unknown>;
        templateName = meta.name as string | undefined;
      } catch { /* ignore */ }
    }

    // Auto-rescale from ZIP's canvas size → 1500 width, proportional height
    const fromW = (raw.width as number)  || 1500;
    const fromH = (raw.height as number) || 2100;
    const targetW = 1500;
    const targetH = 2100;

    if (fromW !== targetW || fromH !== targetH) {
      const pct = (w: number) => `${Math.round(w)}px`;
      warnings.push(`Canvas auto-scaled from ${pct(fromW)}\u00d7${pct(fromH)} \u2192 ${targetW}\u00d7${targetH}.`);
      raw.objects = rescaleToCanvas(raw.objects as any, fromW, fromH, targetW, targetH);
      
      if (raw.backgroundImage && typeof raw.backgroundImage === 'object') {
        const bg = raw.backgroundImage as Record<string, any>;
        if (typeof bg.width === 'number') bg.scaleX = Math.round((targetW / bg.width) * 10000) / 10000;
        if (typeof bg.height === 'number') bg.scaleY = Math.round((targetH / bg.height) * 10000) / 10000;
        bg.left = 0;
        bg.top = 0;
      }

      raw.width  = targetW;
      raw.height = targetH;
    }

    const result = await processTemplateJSON(raw);
    result.warnings.unshift(`ZIP package processed: found ${allFiles.length} files.`);
    if (templateName) result.templateName = templateName;
    return result;

  } catch (e) {
    errors.push(`Failed to read ZIP: ${e instanceof Error ? e.message : String(e)}`);
    return { json: {}, warnings, errors, textCount: 0, imageCount: 0, shapeCount: 0, fontsFixed: [], imagesCompressed: 0 };
  }
}