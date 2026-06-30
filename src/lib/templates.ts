/* ========================================
   WEDDINGCRAFT - TEMPLATE DATA
   20 professional Fabric.js editable templates
   Canvas size: 1500 × 2100 px
   ======================================== */

import type { WeddingTemplate, FabricCanvasJSON } from "./types";

// ========================================
// HELPER: Create a template with common structure
// Coordinates scaled from 1080×1920 → 1500×2100
// xScale ≈ 1.389  |  yScale ≈ 1.094
// ========================================

function createTemplate(
  id: string,
  name: string,
  category: WeddingTemplate["category"],
  tags: string[],
  bgColor: string,
  accentColor: string,
  textColor: string,
  fontFamily: string,
  scriptFont: string,
  propertyIdOrOptions?: string | {
    hasCross?: boolean;
    hasTemple?: boolean;
    hasMoon?: boolean;
    darkTheme?: boolean;
  },
  optionsOrUndefined?: {
    hasCross?: boolean;
    hasTemple?: boolean;
    hasMoon?: boolean;
    darkTheme?: boolean;
  }
): WeddingTemplate {
  const propertyId = typeof propertyIdOrOptions === "string" ? propertyIdOrOptions : undefined;
  const options = typeof propertyIdOrOptions === "object" ? propertyIdOrOptions : optionsOrUndefined;
  const isDark = options?.darkTheme || false;
  const mainTextColor = isDark ? "#FFFFFF" : textColor;
  const subTextColor  = isDark ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.6)";

  const objects: FabricCanvasJSON["objects"] = [];

  // ── Canvas: 1500 × 2100 ──

  // Background rectangle
  objects.push({
    type: "rect", name: "background",
    left: 0, top: 0, width: 1500, height: 2100,
    fill: bgColor, selectable: false, evented: false,
    lockMovementX: true, lockMovementY: true,
  });

  // Decorative top border
  objects.push({
    type: "rect", name: "topBorder",
    left: 56, top: 44, width: 1389, height: 4,
    fill: accentColor, opacity: 0.6, selectable: true,
  });

  // Decorative bottom border
  objects.push({
    type: "rect", name: "bottomBorder",
    left: 56, top: 2052, width: 1389, height: 4,
    fill: accentColor, opacity: 0.6, selectable: true,
  });

  // Inner frame
  objects.push({
    type: "rect", name: "innerFrame",
    left: 83, top: 66, width: 1334, height: 1969,
    fill: "transparent", stroke: accentColor, strokeWidth: 1,
    opacity: 0.4, selectable: true,
  });

  // Religious / Cultural symbol at top
  if (options?.hasCross) {
    objects.push({
      type: "textbox", name: "religiousSymbol",
      text: "✝", left: 681, top: 109, width: 139,
      fontSize: 83, fontFamily: "serif", fill: accentColor,
      textAlign: "center", selectable: true,
    });
  } else if (options?.hasTemple) {
    objects.push({
      type: "textbox", name: "religiousSymbol",
      text: "🪷", left: 681, top: 109, width: 139,
      fontSize: 69, fontFamily: "serif", fill: accentColor,
      textAlign: "center", selectable: true,
    });
  } else if (options?.hasMoon) {
    objects.push({
      type: "textbox", name: "religiousSymbol",
      text: "☪", left: 681, top: 109, width: 139,
      fontSize: 83, fontFamily: "serif", fill: accentColor,
      textAlign: "center", selectable: true,
    });
  }

  // Invitation heading
  objects.push({
    type: "textbox", name: "invitationHeading",
    text: "Wedding Invitation",
    left: 194, top: 219, width: 1111,
    fontSize: 39, fontFamily, fill: subTextColor,
    textAlign: "center", charSpacing: 300, selectable: true, fontWeight: "normal",
  });

  // Decorative line under heading
  objects.push({
    type: "rect", name: "headingLine",
    left: 542, top: 273, width: 417, height: 2,
    fill: accentColor, opacity: 0.5, selectable: true,
  });

  // Invitation message
  objects.push({
    type: "textbox", name: "invitationMessage",
    text: "Together with their families\nrequest the honour of your presence\nat the marriage of",
    left: 194, top: 306, width: 1111,
    fontSize: 31, fontFamily, fill: subTextColor,
    textAlign: "center", lineHeight: 1.6, selectable: true,
  });

  // Bride Name
  objects.push({
    type: "textbox", name: "brideName",
    text: "Sarah Elizabeth",
    left: 194, top: 459, width: 1111,
    fontSize: 100, fontFamily: scriptFont, fill: accentColor,
    textAlign: "center", selectable: true,
  });

  // Ampersand / And
  objects.push({
    type: "textbox", name: "andSymbol",
    text: "&", left: 611, top: 558, width: 278,
    fontSize: 67, fontFamily: scriptFont, fill: accentColor,
    textAlign: "center", opacity: 0.7, selectable: true,
  });

  // Groom Name
  objects.push({
    type: "textbox", name: "groomName",
    text: "James Michael",
    left: 194, top: 623, width: 1111,
    fontSize: 100, fontFamily: scriptFont, fill: accentColor,
    textAlign: "center", selectable: true,
  });

  // Parents section
  objects.push({
    type: "textbox", name: "brideParents",
    text: "Daughter of\nMr. & Mrs. Robert Johnson",
    left: 194, top: 755, width: 528,
    fontSize: 25, fontFamily, fill: subTextColor,
    textAlign: "center", lineHeight: 1.5, selectable: true,
  });

  objects.push({
    type: "textbox", name: "groomParents",
    text: "Son of\nMr. & Mrs. David Williams",
    left: 778, top: 755, width: 528,
    fontSize: 25, fontFamily, fill: subTextColor,
    textAlign: "center", lineHeight: 1.5, selectable: true,
  });

  // Decorative divider 1
  objects.push({
    type: "rect", name: "divider1",
    left: 472, top: 864, width: 556, height: 1,
    fill: accentColor, opacity: 0.4, selectable: true,
  });

  // Date section
  objects.push({
    type: "textbox", name: "weddingDay",
    text: "Saturday",
    left: 194, top: 897, width: 1111,
    fontSize: 33, fontFamily, fill: subTextColor,
    textAlign: "center", charSpacing: 200, selectable: true,
  });

  objects.push({
    type: "textbox", name: "weddingDate",
    text: "25",
    left: 472, top: 941, width: 556,
    fontSize: 167, fontFamily, fill: mainTextColor,
    textAlign: "center", fontWeight: "bold", selectable: true,
  });

  objects.push({
    type: "textbox", name: "weddingMonthYear",
    text: "December 2025",
    left: 333, top: 1083, width: 833,
    fontSize: 39, fontFamily, fill: subTextColor,
    textAlign: "center", charSpacing: 200, selectable: true,
  });

  // Time
  objects.push({
    type: "textbox", name: "weddingTime",
    text: "At Four O'Clock in the Evening",
    left: 194, top: 1148, width: 1111,
    fontSize: 31, fontFamily, fill: subTextColor,
    textAlign: "center", selectable: true,
  });

  // Decorative divider 2
  objects.push({
    type: "rect", name: "divider2",
    left: 472, top: 1203, width: 556, height: 1,
    fill: accentColor, opacity: 0.4, selectable: true,
  });

  // Venue
  objects.push({
    type: "textbox", name: "venueHeading",
    text: "VENUE",
    left: 194, top: 1236, width: 1111,
    fontSize: 25, fontFamily, fill: accentColor,
    textAlign: "center", charSpacing: 400, selectable: true,
  });

  objects.push({
    type: "textbox", name: "venueName",
    text: "The Grand Ballroom",
    left: 194, top: 1280, width: 1111,
    fontSize: 50, fontFamily: scriptFont, fill: mainTextColor,
    textAlign: "center", selectable: true,
  });

  objects.push({
    type: "textbox", name: "venueAddress",
    text: "123 Wedding Avenue, Suite 100\nNew York, NY 10001",
    left: 194, top: 1345, width: 1111,
    fontSize: 25, fontFamily, fill: subTextColor,
    textAlign: "center", lineHeight: 1.5, selectable: true,
  });

  // Reception section
  objects.push({
    type: "textbox", name: "receptionHeading",
    text: "Reception to Follow",
    left: 194, top: 1466, width: 1111,
    fontSize: 39, fontFamily: scriptFont, fill: accentColor,
    textAlign: "center", selectable: true,
  });

  objects.push({
    type: "textbox", name: "receptionDetails",
    text: "Dinner & Celebrations\n7:00 PM Onwards",
    left: 194, top: 1520, width: 1111,
    fontSize: 25, fontFamily, fill: subTextColor,
    textAlign: "center", lineHeight: 1.5, selectable: true,
  });

  // Decorative divider 3
  objects.push({
    type: "rect", name: "divider3",
    left: 472, top: 1608, width: 556, height: 1,
    fill: accentColor, opacity: 0.4, selectable: true,
  });

  // QR Code placeholder
  objects.push({
    type: "rect", name: "qrPlaceholder",
    left: 611, top: 1652, width: 278, height: 219,
    fill: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)",
    stroke: accentColor, strokeWidth: 1,
    opacity: 0.5, rx: 12, ry: 12, selectable: true,
  });

  objects.push({
    type: "textbox", name: "qrLabel",
    text: "Scan for\nDirections",
    left: 611, top: 1695, width: 278,
    fontSize: 22, fontFamily, fill: subTextColor,
    textAlign: "center", lineHeight: 1.4, selectable: true,
  });

  // Footer message
  objects.push({
    type: "textbox", name: "footerMessage",
    text: "We look forward to celebrating with you!",
    left: 194, top: 1925, width: 1111,
    fontSize: 28, fontFamily: scriptFont, fill: accentColor,
    textAlign: "center", selectable: true,
  });

  // RSVP contact
  objects.push({
    type: "textbox", name: "rsvpContact",
    text: "RSVP: +1 (555) 123-4567",
    left: 194, top: 1980, width: 1111,
    fontSize: 22, fontFamily, fill: subTextColor,
    textAlign: "center", selectable: true,
  });

  const canvasJSON: FabricCanvasJSON = {
    version: "6.0.0",
    objects,
    background: bgColor,
  };

  return {
    id, name, category,
    thumbnail: "",
    tags,
    canvasWidth:  1500,
    canvasHeight: 2100,
    propertyId: propertyId || '',
    canvasJSON,
    createdAt: new Date().toISOString(),
  };
}

// ========================================
// TEMPLATE COLLECTION
// ========================================

export const TEMPLATES: WeddingTemplate[] = [
  // WEDDING TEMPLATES
  createTemplate(
    "wedding-elegant-cream", "Elegant Cream", "wedding",
    ["elegant", "cream", "classic", "minimal"],
    "#FFFEF5", "#B76E79", "#2C2C2C", "Cormorant Garamond", "Great Vibes", "WMI-WI-001"
    ),
  createTemplate(
    "wedding-royal-gold", "Royal Gold", "wedding",
    ["royal", "gold", "luxury", "premium"],
    "#FFFFF0", "#D4AF37", "#1a1a2e", "Playfair Display", "Great Vibes", "WMI-WI-002"
    ),
  createTemplate(
    "wedding-midnight-elegance", "Midnight Elegance", "wedding",
    ["dark", "elegant", "navy", "premium"],
    "#0D1B2A", "#D4AF37", "#FFFFFF", "Playfair Display", "Great Vibes", "WMI-WI-001",
      { darkTheme: true }
  ),
  createTemplate(
    "wedding-blush-rose", "Blush Rose", "wedding",
    ["blush", "rose", "pink", "romantic"],
    "#FFF0F3", "#B76E79", "#4A2C2C", "Cormorant Garamond", "Great Vibes", "WMI-WI-003"
    ),
  createTemplate(
    "wedding-sage-garden", "Sage Garden", "wedding",
    ["sage", "green", "garden", "natural"],
    "#F0F5EC", "#6B8E4E", "#2C3E2C", "Cormorant Garamond", "Great Vibes", "WMI-WI-004"
    ),

  // RECEPTION TEMPLATES
  createTemplate(
    "reception-golden-night", "Golden Night Reception", "reception",
    ["golden", "night", "dark", "celebration"],
    "#1A1A2E", "#D4AF37", "#FFFFFF", "Playfair Display", "Great Vibes", "WMI-WI-002",
      { darkTheme: true }
  ),
  createTemplate(
    "reception-champagne", "Champagne Reception", "reception",
    ["champagne", "warm", "elegant"],
    "#F7E7CE", "#B8860B", "#3E2723", "Playfair Display", "Great Vibes", "WMI-WI-005"
    ),

  // ENGAGEMENT TEMPLATES
  createTemplate(
    "engagement-romantic-rose", "Romantic Rose Engagement", "engagement",
    ["romantic", "rose", "love", "engagement"],
    "#FFF5F5", "#E85D75", "#4A2C2C", "Cormorant Garamond", "Great Vibes", "WMI-RI-001"
    ),
  createTemplate(
    "engagement-modern-gold", "Modern Gold Engagement", "engagement",
    ["modern", "gold", "engagement", "minimal"],
    "#FFFFFF", "#C5A55A", "#1a1a2e", "Inter", "Great Vibes", "WMI-RI-002"
    ),

  // CHRISTIAN WEDDING TEMPLATES
  createTemplate(
    "christian-classic-cross", "Classic Cross", "christian",
    ["christian", "cross", "classic", "church"],
    "#FFFFF8", "#722F37", "#2C1810", "Playfair Display", "Great Vibes", "WMI-WI-003",
      { hasCross: true }
  ),
  createTemplate(
    "christian-holy-elegance", "Holy Elegance", "christian",
    ["christian", "holy", "elegant", "burgundy"],
    "#FFF8F0", "#8B3A43", "#3E1E1E", "Cormorant Garamond", "Great Vibes", "WMI-WI-004",
      { hasCross: true }
  ),
  createTemplate(
    "christian-royal-burgundy", "Royal Burgundy", "christian",
    ["christian", "royal", "burgundy", "dark"],
    "#2C0E15", "#D4AF37", "#FFFFFF", "Playfair Display", "Great Vibes", "WMI-WI-005",
      { hasCross: true, darkTheme: true }
  ),

  // TAMIL WEDDING TEMPLATES
  createTemplate(
    "tamil-traditional-gold", "Traditional Gold Tamil", "tamil",
    ["tamil", "traditional", "gold", "temple"],
    "#FFF8E7", "#D4AF37", "#3E2723", "Playfair Display", "Great Vibes", "WMI-RI-001",
      { hasTemple: true }
  ),
  createTemplate(
    "tamil-modern-lotus", "Modern Lotus", "tamil",
    ["tamil", "modern", "lotus", "elegant"],
    "#FFFFF0", "#B76E79", "#2C2C2C", "Cormorant Garamond", "Great Vibes", "WMI-RI-002",
      { hasTemple: true }
  ),

  // MUSLIM WEDDING TEMPLATES
  createTemplate(
    "muslim-elegant-green", "Elegant Green", "muslim",
    ["muslim", "green", "elegant", "crescent"],
    "#F0FFF0", "#2E7D32", "#1B3E1B", "Playfair Display", "Great Vibes", "WMI-EI-001",
      { hasMoon: true }
  ),
  createTemplate(
    "muslim-royal-midnight", "Royal Midnight", "muslim",
    ["muslim", "royal", "dark", "gold"],
    "#0A1628", "#D4AF37", "#FFFFFF", "Playfair Display", "Great Vibes", "WMI-EI-002",
      { hasMoon: true, darkTheme: true }
  ),

  // SAVE THE DATE
  createTemplate(
    "save-date-modern", "Modern Save The Date", "save-the-date",
    ["save-the-date", "modern", "minimal"],
    "#FFFFFF", "#B76E79", "#1a1a2e", "Inter", "Great Vibes", "WMI-EI-001"
    ),

  // MODERN TEMPLATES
  createTemplate(
    "modern-minimalist", "Minimalist Modern", "modern",
    ["modern", "minimal", "clean", "contemporary"],
    "#FFFFFF", "#1a1a2e", "#1a1a2e", "Inter", "Playfair Display"
  ),
  createTemplate(
    "modern-dark-luxury", "Dark Luxury Modern", "modern",
    ["modern", "dark", "luxury", "bold"],
    "#111111", "#E5C76B", "#FFFFFF", "Inter", "Playfair Display",
    { darkTheme: true }
  ),

  // TRADITIONAL
  createTemplate(
    "traditional-ornate-gold", "Ornate Gold Traditional", "traditional",
    ["traditional", "ornate", "gold", "classic"],
    "#FFF8E1", "#B8860B", "#3E2723", "Playfair Display", "Great Vibes", "WMI-EI-002"
    ),
];

// ========================================
// TEMPLATE ACCESS FUNCTIONS
// ========================================

export function getTemplateById(id: string): WeddingTemplate | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

export function getTemplatesByCategory(category: WeddingTemplate["category"]): WeddingTemplate[] {
  return TEMPLATES.filter((t) => t.category === category);
}

export function searchTemplates(query: string): WeddingTemplate[] {
  const q = query.toLowerCase();
  return TEMPLATES.filter(
    (t) =>
      t.name.toLowerCase().includes(q) ||
      t.tags.some((tag) => tag.toLowerCase().includes(q)) ||
      t.category.toLowerCase().includes(q)
  );
}

export function getAllTemplates(): WeddingTemplate[] {
  return [...TEMPLATES];
}
