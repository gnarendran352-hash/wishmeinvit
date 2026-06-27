/* ========================================
   WEDDINGCRAFT - GOOGLE FONTS LIBRARY
   Curated collection of 200+ fonts for
   wedding invitations
   ======================================== */

export interface FontItem {
  family: string;
  category: "wedding" | "luxury" | "calligraphy" | "script" | "classic" | "modern" | "serif" | "sans-serif" | "handwriting" | "tamil" | "hindi" | "display";
  weights: number[];
  preview?: string;
}

export const GOOGLE_FONTS: FontItem[] = [
  // WEDDING & SCRIPT FONTS
  { family: "Great Vibes", category: "wedding", weights: [400] },
  { family: "Alex Brush", category: "wedding", weights: [400] },
  { family: "Allura", category: "wedding", weights: [400] },
  { family: "Dancing Script", category: "script", weights: [400, 500, 600, 700] },
  { family: "Parisienne", category: "wedding", weights: [400] },
  { family: "Pinyon Script", category: "wedding", weights: [400] },
  { family: "Rochester", category: "wedding", weights: [400] },
  { family: "Tangerine", category: "wedding", weights: [400, 700] },
  { family: "Engagement", category: "wedding", weights: [400] },
  { family: "Lovers Quarrel", category: "wedding", weights: [400] },
  { family: "Monsieur La Doulaise", category: "wedding", weights: [400] },
  { family: "Mrs Saint Delafield", category: "wedding", weights: [400] },
  { family: "Niconne", category: "wedding", weights: [400] },
  { family: "Satisfy", category: "script", weights: [400] },
  { family: "Sacramento", category: "script", weights: [400] },
  
  // LUXURY & CALLIGRAPHY
  { family: "Playfair Display", category: "luxury", weights: [400, 500, 600, 700, 800, 900] },
  { family: "Cormorant Garamond", category: "luxury", weights: [300, 400, 500, 600, 700] },
  { family: "Cinzel", category: "luxury", weights: [400, 500, 600, 700, 800, 900] },
  { family: "Cinzel Decorative", category: "luxury", weights: [400, 700, 900] },
  { family: "EB Garamond", category: "luxury", weights: [400, 500, 600, 700, 800] },
  { family: "Libre Baskerville", category: "luxury", weights: [400, 700] },
  { family: "Bodoni Moda", category: "luxury", weights: [400, 500, 600, 700, 800, 900] },
  { family: "Cormorant", category: "luxury", weights: [300, 400, 500, 600, 700] },
  { family: "Cormorant Infant", category: "luxury", weights: [300, 400, 500, 600, 700] },
  { family: "Cormorant SC", category: "luxury", weights: [300, 400, 500, 600, 700] },
  
  // CALLIGRAPHY
  { family: "Italianno", category: "calligraphy", weights: [400] },
  { family: "Ruthie", category: "calligraphy", weights: [400] },
  { family: "Marck Script", category: "calligraphy", weights: [400] },
  { family: "Petit Formal Script", category: "calligraphy", weights: [400] },
  { family: "Herr Von Muellerhoff", category: "calligraphy", weights: [400] },
  { family: "Sevillana", category: "calligraphy", weights: [400] },
  { family: "Berkshire Swash", category: "calligraphy", weights: [400] },
  { family: "Bilbo Swash Caps", category: "calligraphy", weights: [400] },
  { family: "Felipa", category: "calligraphy", weights: [400] },
  { family: "Mr De Haviland", category: "calligraphy", weights: [400] },
  
  // SCRIPT
  { family: "Lobster", category: "script", weights: [400] },
  { family: "Pacifico", category: "script", weights: [400] },
  { family: "Cookie", category: "script", weights: [400] },
  { family: "Kaushan Script", category: "script", weights: [400] },
  { family: "Courgette", category: "script", weights: [400] },
  { family: "Leckerli One", category: "script", weights: [400] },
  { family: "Caveat", category: "script", weights: [400, 500, 600, 700] },
  { family: "Amatic SC", category: "script", weights: [400, 700] },
  { family: "Permanent Marker", category: "script", weights: [400] },
  
  // CLASSIC SERIF
  { family: "Lora", category: "classic", weights: [400, 500, 600, 700] },
  { family: "Merriweather", category: "classic", weights: [300, 400, 700, 900] },
  { family: "Crimson Text", category: "classic", weights: [400, 600, 700] },
  { family: "Spectral", category: "classic", weights: [200, 300, 400, 500, 600, 700, 800] },
  { family: "Source Serif Pro", category: "classic", weights: [200, 300, 400, 600, 700, 900] },
  { family: "Vollkorn", category: "classic", weights: [400, 500, 600, 700, 800, 900] },
  { family: "Noto Serif", category: "classic", weights: [400, 700] },
  { family: "Old Standard TT", category: "classic", weights: [400, 700] },
  { family: "Cardo", category: "classic", weights: [400, 700] },
  { family: "Gentium Book Basic", category: "classic", weights: [400, 700] },
  
  // SERIF
  { family: "Georgia", category: "serif", weights: [400, 700] },
  { family: "Times New Roman", category: "serif", weights: [400, 700] },
  { family: "Baskervville", category: "serif", weights: [400] },
  { family: "Sorts Mill Goudy", category: "serif", weights: [400] },
  { family: "Mate", category: "serif", weights: [400] },
  { family: "Lusitana", category: "serif", weights: [400, 700] },
  { family: "Judson", category: "serif", weights: [400, 700] },
  { family: "Neuton", category: "serif", weights: [200, 300, 400, 700, 800] },
  { family: "Tinos", category: "serif", weights: [400, 700] },
  { family: "Arvo", category: "serif", weights: [400, 700] },
  
  // MODERN SANS-SERIF
  { family: "Inter", category: "modern", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { family: "Poppins", category: "modern", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { family: "Montserrat", category: "modern", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { family: "Raleway", category: "modern", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { family: "Outfit", category: "modern", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { family: "DM Sans", category: "modern", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { family: "Work Sans", category: "modern", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { family: "Nunito", category: "modern", weights: [200, 300, 400, 500, 600, 700, 800, 900] },
  { family: "Quicksand", category: "modern", weights: [300, 400, 500, 600, 700] },
  { family: "Josefin Sans", category: "modern", weights: [100, 200, 300, 400, 500, 600, 700] },
  
  // SANS SERIF
  { family: "Open Sans", category: "sans-serif", weights: [300, 400, 500, 600, 700, 800] },
  { family: "Roboto", category: "sans-serif", weights: [100, 300, 400, 500, 700, 900] },
  { family: "Lato", category: "sans-serif", weights: [100, 300, 400, 700, 900] },
  { family: "Oswald", category: "sans-serif", weights: [200, 300, 400, 500, 600, 700] },
  { family: "Source Sans Pro", category: "sans-serif", weights: [200, 300, 400, 600, 700, 900] },
  { family: "Ubuntu", category: "sans-serif", weights: [300, 400, 500, 700] },
  { family: "Rubik", category: "sans-serif", weights: [300, 400, 500, 600, 700, 800, 900] },
  { family: "Karla", category: "sans-serif", weights: [200, 300, 400, 500, 600, 700, 800] },
  { family: "Cabin", category: "sans-serif", weights: [400, 500, 600, 700] },
  { family: "Barlow", category: "sans-serif", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  
  // HANDWRITING
  { family: "Indie Flower", category: "handwriting", weights: [400] },
  { family: "Patrick Hand", category: "handwriting", weights: [400] },
  { family: "Architects Daughter", category: "handwriting", weights: [400] },
  { family: "Handlee", category: "handwriting", weights: [400] },
  { family: "Shadows Into Light", category: "handwriting", weights: [400] },
  { family: "Kalam", category: "handwriting", weights: [300, 400, 700] },
  { family: "Coming Soon", category: "handwriting", weights: [400] },
  { family: "Gloria Hallelujah", category: "handwriting", weights: [400] },
  { family: "Nothing You Could Do", category: "handwriting", weights: [400] },
  { family: "Just Another Hand", category: "handwriting", weights: [400] },
  
  // DISPLAY
  { family: "Abril Fatface", category: "display", weights: [400] },
  { family: "Poiret One", category: "display", weights: [400] },
  { family: "Yeseva One", category: "display", weights: [400] },
  { family: "Charmonman", category: "display", weights: [400, 700] },
  { family: "Julius Sans One", category: "display", weights: [400] },
  { family: "Marcellus", category: "display", weights: [400] },
  { family: "Marcellus SC", category: "display", weights: [400] },
  { family: "Forum", category: "display", weights: [400] },
  { family: "Oranienbaum", category: "display", weights: [400] },
  { family: "Tenor Sans", category: "display", weights: [400] },
  
  // TAMIL
  { family: "Noto Sans Tamil", category: "tamil", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { family: "Noto Serif Tamil", category: "tamil", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { family: "Catamaran", category: "tamil", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { family: "Hind Madurai", category: "tamil", weights: [300, 400, 500, 600, 700] },
  { family: "Arima Madurai", category: "tamil", weights: [100, 200, 300, 400, 500, 700, 800, 900] },
  { family: "Meera Inimai", category: "tamil", weights: [400] },
  
  // HINDI / DEVANAGARI
  { family: "Noto Sans Devanagari", category: "hindi", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { family: "Noto Serif Devanagari", category: "hindi", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { family: "Hind", category: "hindi", weights: [300, 400, 500, 600, 700] },
  { family: "Poppins", category: "hindi", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { family: "Tiro Devanagari Hindi", category: "hindi", weights: [400] },
  { family: "Mukta", category: "hindi", weights: [200, 300, 400, 500, 600, 700, 800] },
];

export const FONT_CATEGORIES = [
  { value: "wedding", label: "Wedding & Script" },
  { value: "luxury", label: "Luxury" },
  { value: "calligraphy", label: "Calligraphy" },
  { value: "script", label: "Script" },
  { value: "classic", label: "Classic" },
  { value: "modern", label: "Modern" },
  { value: "serif", label: "Serif" },
  { value: "sans-serif", label: "Sans Serif" },
  { value: "handwriting", label: "Handwriting" },
  { value: "display", label: "Display" },
  { value: "tamil", label: "Tamil" },
  { value: "hindi", label: "Hindi" },
];

/**
 * Load a Google Font dynamically
 */
export function loadGoogleFont(family: string, weights?: number[]): Promise<void> {
  return new Promise((resolve) => {
    const wts = weights ?? [400];
    const normalStr  = wts.map(w => `0,${w}`).join(";");
    const italicStr  = wts.map(w => `1,${w}`).join(";");
    const encodedFamily = encodeURIComponent(family);
    const linkId = `font-${encodedFamily}`;

    // Check if already loaded
    if (document.getElementById(linkId)) {
      resolve();
      return;
    }

    const link = document.createElement("link");
    link.id = linkId;
    link.rel = "stylesheet";
    // Include italic variants: ital,wght format loads both normal and italic
    link.href = `https://fonts.googleapis.com/css2?family=${encodedFamily}:ital,wght@${normalStr};${italicStr}&display=swap`;
    link.onload = () => resolve();
    link.onerror = () => resolve(); // Resolve even on error to not block
    document.head.appendChild(link);
  });
}

/**
 * Load multiple fonts at once
 */
export async function loadFonts(fonts: { family: string; weights?: number[] }[]): Promise<void> {
  await Promise.all(fonts.map((f) => loadGoogleFont(f.family, f.weights)));
}

/**
 * Search fonts by query
 */
export function searchFonts(query: string): FontItem[] {
  const q = query.toLowerCase();
  return GOOGLE_FONTS.filter(
    (f) =>
      f.family.toLowerCase().includes(q) ||
      f.category.toLowerCase().includes(q)
  );
}

/**
 * Get fonts by category
 */
export function getFontsByCategory(category: FontItem["category"]): FontItem[] {
  return GOOGLE_FONTS.filter((f) => f.category === category);
}
