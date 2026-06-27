/* ========================================
   WEDDINGCRAFT - SVG ASSETS LIBRARY
   Complete collection of frames, borders,
   elements, icons, shapes, and decorations
   ======================================== */

import type { AssetItem } from "./types";

// ========================================
// FRAMES
// ========================================
export const FRAMES: AssetItem[] = [
  {
    id: "frame-floral-1",
    name: "Floral Wreath",
    category: "frames",
    subcategory: "floral",
    type: "svg",
    content: `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg"><ellipse cx="200" cy="200" rx="170" ry="170" fill="none" stroke="#B76E79" stroke-width="2"/><g fill="#B76E79" opacity="0.6"><circle cx="200" cy="30" r="12"/><circle cx="340" cy="100" r="10"/><circle cx="370" cy="200" r="12"/><circle cx="340" cy="300" r="10"/><circle cx="200" cy="370" r="12"/><circle cx="60" cy="300" r="10"/><circle cx="30" cy="200" r="12"/><circle cx="60" cy="100" r="10"/></g><g fill="none" stroke="#9DC183" stroke-width="1.5" opacity="0.7"><path d="M200 30 Q220 50 210 70"/><path d="M340 100 Q320 120 330 140"/><path d="M370 200 Q350 220 360 240"/><path d="M340 300 Q320 280 330 260"/><path d="M200 370 Q180 350 190 330"/><path d="M60 300 Q80 280 70 260"/><path d="M30 200 Q50 180 40 160"/><path d="M60 100 Q80 120 70 140"/></g><g fill="#D4AF37" opacity="0.4"><circle cx="180" cy="35" r="5"/><circle cx="220" cy="35" r="5"/><circle cx="350" cy="90" r="4"/><circle cx="330" cy="110" r="4"/><circle cx="175" cy="365" r="5"/><circle cx="225" cy="365" r="5"/></g></svg>`,
    tags: ["floral", "wreath", "round"],
  },
  {
    id: "frame-gold-rect",
    name: "Gold Rectangle",
    category: "frames",
    subcategory: "gold",
    type: "svg",
    content: `<svg viewBox="0 0 400 500" xmlns="http://www.w3.org/2000/svg"><rect x="20" y="20" width="360" height="460" fill="none" stroke="#D4AF37" stroke-width="3" rx="8"/><rect x="30" y="30" width="340" height="440" fill="none" stroke="#D4AF37" stroke-width="1" rx="5" opacity="0.5"/><g fill="#D4AF37"><polygon points="20,20 40,20 20,40"/><polygon points="360,20 380,20 380,40"/><polygon points="20,460 40,480 20,480"/><polygon points="380,460 380,480 360,480"/></g></svg>`,
    tags: ["gold", "rectangle", "elegant"],
  },
  {
    id: "frame-floral-rect",
    name: "Floral Rectangle",
    category: "frames",
    subcategory: "floral",
    type: "svg",
    content: `<svg viewBox="0 0 400 500" xmlns="http://www.w3.org/2000/svg"><rect x="30" y="30" width="340" height="440" fill="none" stroke="#B76E79" stroke-width="2" rx="12"/><g fill="#B76E79" opacity="0.5"><circle cx="30" cy="30" r="15"/><circle cx="370" cy="30" r="15"/><circle cx="30" cy="470" r="15"/><circle cx="370" cy="470" r="15"/><circle cx="200" cy="20" r="10"/><circle cx="200" cy="480" r="10"/></g><g fill="none" stroke="#9DC183" stroke-width="1.2"><path d="M45 30 Q60 10 80 25"/><path d="M320 30 Q340 10 355 25"/><path d="M45 470 Q60 490 80 475"/><path d="M320 470 Q340 490 355 475"/></g></svg>`,
    tags: ["floral", "rectangle", "pink"],
  },
  {
    id: "frame-royal",
    name: "Royal Ornate",
    category: "frames",
    subcategory: "luxury",
    type: "svg",
    content: `<svg viewBox="0 0 400 500" xmlns="http://www.w3.org/2000/svg"><rect x="15" y="15" width="370" height="470" fill="none" stroke="#D4AF37" stroke-width="2.5" rx="3"/><rect x="25" y="25" width="350" height="450" fill="none" stroke="#D4AF37" stroke-width="1" rx="2" stroke-dasharray="8 4"/><g fill="#D4AF37" opacity="0.7"><path d="M200 5 L210 15 L200 25 L190 15Z"/><path d="M200 475 L210 485 L200 495 L190 485Z"/><path d="M5 250 L15 240 L25 250 L15 260Z"/><path d="M375 250 L385 240 L395 250 L385 260Z"/></g><g stroke="#D4AF37" stroke-width="1.5" fill="none" opacity="0.5"><path d="M15 15 Q80 0 145 15"/><path d="M255 15 Q320 0 385 15"/><path d="M15 485 Q80 500 145 485"/><path d="M255 485 Q320 500 385 485"/></g></svg>`,
    tags: ["royal", "ornate", "luxury", "gold"],
  },
  {
    id: "frame-christian",
    name: "Christian Cross Frame",
    category: "frames",
    subcategory: "christian",
    type: "svg",
    content: `<svg viewBox="0 0 400 500" xmlns="http://www.w3.org/2000/svg"><rect x="20" y="20" width="360" height="460" fill="none" stroke="#722F37" stroke-width="2" rx="15"/><g fill="#722F37" opacity="0.3"><path d="M195 35 L205 35 L205 55 L215 55 L215 65 L205 65 L205 85 L195 85 L195 65 L185 65 L185 55 L195 55Z"/><path d="M195 415 L205 415 L205 435 L215 435 L215 445 L205 445 L205 465 L195 465 L195 445 L185 445 L185 435 L195 435Z"/></g><g fill="none" stroke="#B76E79" stroke-width="1" opacity="0.4"><path d="M50 30 Q100 20 150 30"/><path d="M250 30 Q300 20 350 30"/><path d="M50 470 Q100 480 150 470"/><path d="M250 470 Q300 480 350 470"/></g></svg>`,
    tags: ["christian", "cross", "church"],
  },
  {
    id: "frame-temple",
    name: "Temple Arch",
    category: "frames",
    subcategory: "temple",
    type: "svg",
    content: `<svg viewBox="0 0 400 500" xmlns="http://www.w3.org/2000/svg"><path d="M40 480 L40 80 Q40 20 200 20 Q360 20 360 80 L360 480" fill="none" stroke="#D4AF37" stroke-width="3"/><path d="M55 480 L55 90 Q55 40 200 40 Q345 40 345 90 L345 480" fill="none" stroke="#D4AF37" stroke-width="1" opacity="0.5"/><g fill="#D4AF37" opacity="0.5"><circle cx="200" cy="20" r="8"/><circle cx="40" cy="480" r="6"/><circle cx="360" cy="480" r="6"/></g><path d="M190 15 L200 5 L210 15" fill="none" stroke="#D4AF37" stroke-width="2"/></svg>`,
    tags: ["temple", "arch", "indian", "traditional"],
  },
  {
    id: "frame-oval-floral",
    name: "Oval Floral",
    category: "frames",
    subcategory: "floral",
    type: "svg",
    content: `<svg viewBox="0 0 400 500" xmlns="http://www.w3.org/2000/svg"><ellipse cx="200" cy="250" rx="160" ry="200" fill="none" stroke="#B76E79" stroke-width="2"/><g fill="#B76E79" opacity="0.5"><circle cx="200" cy="50" r="14"/><circle cx="340" cy="150" r="12"/><circle cx="350" cy="250" r="14"/><circle cx="340" cy="350" r="12"/><circle cx="200" cy="450" r="14"/><circle cx="60" cy="350" r="12"/><circle cx="50" cy="250" r="14"/><circle cx="60" cy="150" r="12"/></g><g fill="#9DC183" opacity="0.4"><ellipse cx="200" cy="45" rx="8" ry="4"/><ellipse cx="200" cy="455" rx="8" ry="4"/><ellipse cx="45" cy="250" rx="4" ry="8"/><ellipse cx="355" cy="250" rx="4" ry="8"/></g></svg>`,
    tags: ["oval", "floral", "elegant"],
  },
  {
    id: "frame-double-line",
    name: "Double Line Classic",
    category: "frames",
    subcategory: "luxury",
    type: "svg",
    content: `<svg viewBox="0 0 400 500" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="10" width="380" height="480" fill="none" stroke="#D4AF37" stroke-width="2"/><rect x="20" y="20" width="360" height="460" fill="none" stroke="#D4AF37" stroke-width="2"/><g fill="#D4AF37"><rect x="8" y="8" width="15" height="15" rx="2"/><rect x="377" y="8" width="15" height="15" rx="2"/><rect x="8" y="477" width="15" height="15" rx="2"/><rect x="377" y="477" width="15" height="15" rx="2"/></g></svg>`,
    tags: ["double", "line", "classic", "gold"],
  },
  {
    id: "frame-photo-circle",
    name: "Circle Photo Frame",
    category: "frames",
    subcategory: "photo",
    type: "svg",
    content: `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg"><circle cx="150" cy="150" r="140" fill="none" stroke="#D4AF37" stroke-width="3"/><circle cx="150" cy="150" r="130" fill="none" stroke="#D4AF37" stroke-width="1" opacity="0.5"/><circle cx="150" cy="150" r="125" fill="none" stroke="#B76E79" stroke-width="0.5" stroke-dasharray="4 4"/><g fill="#D4AF37" opacity="0.6"><circle cx="150" cy="10" r="5"/><circle cx="150" cy="290" r="5"/><circle cx="10" cy="150" r="5"/><circle cx="290" cy="150" r="5"/></g></svg>`,
    tags: ["photo", "circle", "portrait"],
  },
  {
    id: "frame-vintage",
    name: "Vintage Ornate",
    category: "frames",
    subcategory: "vintage",
    type: "svg",
    content: `<svg viewBox="0 0 400 500" xmlns="http://www.w3.org/2000/svg"><rect x="25" y="25" width="350" height="450" fill="none" stroke="#8B7355" stroke-width="2" rx="5"/><g stroke="#8B7355" fill="none" stroke-width="1.5" opacity="0.6"><path d="M25 25 Q70 10 115 25 M285 25 Q330 10 375 25"/><path d="M25 475 Q70 490 115 475 M285 475 Q330 490 375 475"/><path d="M25 25 Q10 70 25 115 M25 385 Q10 430 25 475"/><path d="M375 25 Q390 70 375 115 M375 385 Q390 430 375 475"/></g><g fill="#8B7355" opacity="0.4"><path d="M200 15 L205 25 L200 20 L195 25Z"/><path d="M200 485 L205 475 L200 480 L195 475Z"/></g></svg>`,
    tags: ["vintage", "ornate", "antique"],
  },
];

// ========================================
// BORDERS
// ========================================
export const BORDERS: AssetItem[] = [
  {
    id: "border-gold-1",
    name: "Gold Line Border",
    category: "borders",
    subcategory: "gold",
    type: "svg",
    content: `<svg viewBox="0 0 400 20" xmlns="http://www.w3.org/2000/svg"><line x1="0" y1="10" x2="400" y2="10" stroke="#D4AF37" stroke-width="2"/><line x1="10" y1="5" x2="390" y2="5" stroke="#D4AF37" stroke-width="0.5" opacity="0.5"/><line x1="10" y1="15" x2="390" y2="15" stroke="#D4AF37" stroke-width="0.5" opacity="0.5"/><circle cx="200" cy="10" r="4" fill="#D4AF37"/></svg>`,
    tags: ["gold", "line", "simple"],
  },
  {
    id: "border-floral-1",
    name: "Floral Divider",
    category: "borders",
    subcategory: "floral",
    type: "svg",
    content: `<svg viewBox="0 0 400 40" xmlns="http://www.w3.org/2000/svg"><line x1="0" y1="20" x2="160" y2="20" stroke="#B76E79" stroke-width="1"/><line x1="240" y1="20" x2="400" y2="20" stroke="#B76E79" stroke-width="1"/><g fill="#B76E79" opacity="0.7"><circle cx="200" cy="20" r="8"/><circle cx="180" cy="15" r="4"/><circle cx="220" cy="15" r="4"/><circle cx="180" cy="25" r="4"/><circle cx="220" cy="25" r="4"/></g><g fill="#9DC183" opacity="0.5"><ellipse cx="170" cy="18" rx="6" ry="3" transform="rotate(-30 170 18)"/><ellipse cx="230" cy="18" rx="6" ry="3" transform="rotate(30 230 18)"/></g></svg>`,
    tags: ["floral", "divider", "pink"],
  },
  {
    id: "border-luxury-1",
    name: "Luxury Ornament",
    category: "borders",
    subcategory: "luxury",
    type: "svg",
    content: `<svg viewBox="0 0 400 30" xmlns="http://www.w3.org/2000/svg"><line x1="0" y1="15" x2="150" y2="15" stroke="#D4AF37" stroke-width="1"/><line x1="250" y1="15" x2="400" y2="15" stroke="#D4AF37" stroke-width="1"/><g fill="none" stroke="#D4AF37" stroke-width="1.5"><path d="M160 15 Q180 0 200 15 Q220 30 240 15"/></g><circle cx="200" cy="15" r="3" fill="#D4AF37"/></svg>`,
    tags: ["luxury", "ornament", "gold"],
  },
  {
    id: "border-christian-1",
    name: "Christian Cross Border",
    category: "borders",
    subcategory: "christian",
    type: "svg",
    content: `<svg viewBox="0 0 400 30" xmlns="http://www.w3.org/2000/svg"><line x1="0" y1="15" x2="175" y2="15" stroke="#722F37" stroke-width="1.5"/><line x1="225" y1="15" x2="400" y2="15" stroke="#722F37" stroke-width="1.5"/><g fill="#722F37"><rect x="196" y="3" width="8" height="24" rx="1"/><rect x="188" y="9" width="24" height="8" rx="1"/></g></svg>`,
    tags: ["christian", "cross", "border"],
  },
  {
    id: "border-temple-1",
    name: "Temple Pattern",
    category: "borders",
    subcategory: "temple",
    type: "svg",
    content: `<svg viewBox="0 0 400 25" xmlns="http://www.w3.org/2000/svg"><g fill="#D4AF37" opacity="0.7"><path d="M0 12 L10 2 L20 12 L10 22Z"/><path d="M20 12 L30 2 L40 12 L30 22Z"/><path d="M40 12 L50 2 L60 12 L50 22Z"/><path d="M60 12 L70 2 L80 12 L70 22Z"/><path d="M80 12 L90 2 L100 12 L90 22Z"/><path d="M100 12 L110 2 L120 12 L110 22Z"/><path d="M120 12 L130 2 L140 12 L130 22Z"/><path d="M140 12 L150 2 L160 12 L150 22Z"/><path d="M160 12 L170 2 L180 12 L170 22Z"/><path d="M180 12 L190 2 L200 12 L190 22Z"/><path d="M200 12 L210 2 L220 12 L210 22Z"/><path d="M220 12 L230 2 L240 12 L230 22Z"/><path d="M240 12 L250 2 L260 12 L250 22Z"/><path d="M260 12 L270 2 L280 12 L270 22Z"/><path d="M280 12 L290 2 L300 12 L290 22Z"/><path d="M300 12 L310 2 L320 12 L310 22Z"/><path d="M320 12 L330 2 L340 12 L330 22Z"/><path d="M340 12 L350 2 L360 12 L350 22Z"/><path d="M360 12 L370 2 L380 12 L370 22Z"/><path d="M380 12 L390 2 L400 12 L390 22Z"/></g></svg>`,
    tags: ["temple", "pattern", "traditional"],
  },
  {
    id: "border-modern-1",
    name: "Modern Minimal",
    category: "borders",
    subcategory: "modern",
    type: "svg",
    content: `<svg viewBox="0 0 400 10" xmlns="http://www.w3.org/2000/svg"><line x1="50" y1="5" x2="175" y2="5" stroke="#1a1a2e" stroke-width="1.5"/><circle cx="200" cy="5" r="3" fill="#B76E79"/><line x1="225" y1="5" x2="350" y2="5" stroke="#1a1a2e" stroke-width="1.5"/></svg>`,
    tags: ["modern", "minimal", "clean"],
  },
  {
    id: "border-decorative-1",
    name: "Decorative Scroll",
    category: "borders",
    subcategory: "decorative",
    type: "svg",
    content: `<svg viewBox="0 0 400 40" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#D4AF37" stroke-width="1.5"><path d="M0 20 Q50 0 100 20 Q150 40 200 20 Q250 0 300 20 Q350 40 400 20"/></g><g fill="#D4AF37" opacity="0.5"><circle cx="100" cy="20" r="3"/><circle cx="200" cy="20" r="3"/><circle cx="300" cy="20" r="3"/></g></svg>`,
    tags: ["decorative", "scroll", "wave"],
  },
];

// ========================================
// DECORATIVE ELEMENTS
// ========================================
export const ELEMENTS: AssetItem[] = [
  {
    id: "elem-rose",
    name: "Rose",
    category: "elements",
    subcategory: "flowers",
    type: "svg",
    content: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><g transform="translate(50,50)"><circle r="12" fill="#E8A0A0"/><circle r="8" fill="#D4787E"/><circle r="4" fill="#C05060"/><g fill="none" stroke="#D4787E" stroke-width="1.5"><path d="M0-12 Q8-18 12-12"/><path d="M12 0 Q18 8 12 12"/><path d="M0 12 Q-8 18 -12 12"/><path d="M-12 0 Q-18-8-12-12"/></g><g fill="#9DC183"><ellipse cx="0" cy="20" rx="5" ry="12" transform="rotate(-20)"/><ellipse cx="0" cy="20" rx="5" ry="12" transform="rotate(20)"/></g></g></svg>`,
    tags: ["rose", "flower", "red"],
  },
  {
    id: "elem-lotus",
    name: "Lotus",
    category: "elements",
    subcategory: "flowers",
    type: "svg",
    content: `<svg viewBox="0 0 100 80" xmlns="http://www.w3.org/2000/svg"><g transform="translate(50,60)"><path d="M0-40 Q-15-20 0 0 Q15-20 0-40" fill="#FFB6C1" opacity="0.8"/><path d="M-20-30 Q-25-10 0 0 Q-5-15-20-30" fill="#FFB6C1" opacity="0.6"/><path d="M20-30 Q25-10 0 0 Q5-15 20-30" fill="#FFB6C1" opacity="0.6"/><path d="M-35-20 Q-30 0 0 0 Q-15-5-35-20" fill="#FFB6C1" opacity="0.4"/><path d="M35-20 Q30 0 0 0 Q15-5 35-20" fill="#FFB6C1" opacity="0.4"/><circle cx="0" cy="-15" r="5" fill="#D4AF37" opacity="0.6"/></g></svg>`,
    tags: ["lotus", "flower", "indian"],
  },
  {
    id: "elem-rings",
    name: "Wedding Rings",
    category: "elements",
    subcategory: "wedding",
    type: "svg",
    content: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg"><circle cx="45" cy="40" r="25" fill="none" stroke="#D4AF37" stroke-width="4"/><circle cx="75" cy="40" r="25" fill="none" stroke="#D4AF37" stroke-width="4"/><circle cx="45" cy="40" r="21" fill="none" stroke="#E5C76B" stroke-width="1" opacity="0.5"/><circle cx="75" cy="40" r="21" fill="none" stroke="#E5C76B" stroke-width="1" opacity="0.5"/><circle cx="60" cy="25" r="4" fill="#D4AF37" opacity="0.7"/></svg>`,
    tags: ["rings", "wedding", "gold"],
  },
  {
    id: "elem-heart",
    name: "Love Heart",
    category: "elements",
    subcategory: "wedding",
    type: "svg",
    content: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M50 90 C20 60 0 40 0 25 C0 10 15 0 30 0 C40 0 48 5 50 15 C52 5 60 0 70 0 C85 0 100 10 100 25 C100 40 80 60 50 90Z" fill="#B76E79"/></svg>`,
    tags: ["heart", "love", "romantic"],
  },
  {
    id: "elem-cross",
    name: "Christian Cross",
    category: "elements",
    subcategory: "christian",
    type: "svg",
    content: `<svg viewBox="0 0 60 80" xmlns="http://www.w3.org/2000/svg"><rect x="22" y="0" width="16" height="80" rx="2" fill="#722F37"/><rect x="5" y="18" width="50" height="16" rx="2" fill="#722F37"/><rect x="25" y="3" width="10" height="74" rx="1" fill="#8B3A43" opacity="0.5"/><rect x="8" y="21" width="44" height="10" rx="1" fill="#8B3A43" opacity="0.5"/></svg>`,
    tags: ["cross", "christian", "religious"],
  },
  {
    id: "elem-peacock",
    name: "Peacock",
    category: "elements",
    subcategory: "traditional",
    type: "svg",
    content: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><g transform="translate(60,80)"><path d="M0 0 Q-5-30-30-50 Q-10-40 0-20" fill="#1E6B4E" opacity="0.7"/><path d="M0 0 Q0-35-15-55 Q-5-45 0-20" fill="#2E8B57" opacity="0.7"/><path d="M0 0 Q5-35 15-55 Q5-45 0-20" fill="#2E8B57" opacity="0.7"/><path d="M0 0 Q5-30 30-50 Q10-40 0-20" fill="#1E6B4E" opacity="0.7"/><path d="M0 0 Q-8-25-40-40 Q-15-35 0-15" fill="#1E6B4E" opacity="0.5"/><path d="M0 0 Q8-25 40-40 Q15-35 0-15" fill="#1E6B4E" opacity="0.5"/><g fill="#D4AF37" opacity="0.6"><circle cx="-25" cy="-45" r="4"/><circle cx="-12" cy="-50" r="4"/><circle cx="12" cy="-50" r="4"/><circle cx="25" cy="-45" r="4"/><circle cx="-35" cy="-35" r="3"/><circle cx="35" cy="-35" r="3"/></g><ellipse cx="0" cy="-5" rx="6" ry="10" fill="#1E6B4E"/><circle cx="0" cy="-12" r="4" fill="#2E8B57"/><path d="M-2-14 L0-18 L2-14" fill="#D4AF37" opacity="0.7"/></g></svg>`,
    tags: ["peacock", "bird", "indian", "traditional"],
  },
  {
    id: "elem-garland",
    name: "Flower Garland",
    category: "elements",
    subcategory: "flowers",
    type: "svg",
    content: `<svg viewBox="0 0 300 60" xmlns="http://www.w3.org/2000/svg"><path d="M0 10 Q75 50 150 10 Q225 50 300 10" fill="none" stroke="#9DC183" stroke-width="2"/><g fill="#FFB6C1"><circle cx="30" cy="20" r="6"/><circle cx="75" cy="35" r="7"/><circle cx="120" cy="25" r="6"/><circle cx="150" cy="15" r="7"/><circle cx="180" cy="25" r="6"/><circle cx="225" cy="35" r="7"/><circle cx="270" cy="20" r="6"/></g><g fill="#FFFDD0" opacity="0.7"><circle cx="30" cy="20" r="3"/><circle cx="75" cy="35" r="3.5"/><circle cx="120" cy="25" r="3"/><circle cx="150" cy="15" r="3.5"/><circle cx="180" cy="25" r="3"/><circle cx="225" cy="35" r="3.5"/><circle cx="270" cy="20" r="3"/></g></svg>`,
    tags: ["garland", "flowers", "decoration"],
  },
  {
    id: "elem-mandala",
    name: "Mandala",
    category: "elements",
    subcategory: "traditional",
    type: "svg",
    content: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><g transform="translate(100,100)" fill="none" stroke="#D4AF37" stroke-width="1"><circle r="20"/><circle r="35"/><circle r="50"/><circle r="65"/><circle r="80"/><g stroke-width="0.8" opacity="0.6"><line x1="0" y1="-80" x2="0" y2="80"/><line x1="-80" y1="0" x2="80" y2="0"/><line x1="-57" y1="-57" x2="57" y2="57"/><line x1="57" y1="-57" x2="-57" y2="57"/></g><g fill="#D4AF37" opacity="0.4"><circle cx="0" cy="-50" r="5"/><circle cx="50" cy="0" r="5"/><circle cx="0" cy="50" r="5"/><circle cx="-50" cy="0" r="5"/><circle cx="-35" cy="-35" r="4"/><circle cx="35" cy="-35" r="4"/><circle cx="35" cy="35" r="4"/><circle cx="-35" cy="35" r="4"/></g></g></svg>`,
    tags: ["mandala", "pattern", "indian"],
  },
  {
    id: "elem-dove",
    name: "Dove",
    category: "elements",
    subcategory: "christian",
    type: "svg",
    content: `<svg viewBox="0 0 100 80" xmlns="http://www.w3.org/2000/svg"><g fill="#E8E8E8" stroke="#ccc" stroke-width="0.5"><path d="M30 50 Q20 30 40 25 Q35 20 45 15 Q50 20 50 30 Q55 20 60 25 Q65 20 70 25 Q60 30 55 35 Q70 30 75 35 Q65 40 55 40 L45 55Z"/><path d="M30 50 Q25 55 30 60 Q35 55 35 50" fill="#D4AF37" stroke="none"/></g><circle cx="45" cy="30" r="1.5" fill="#333"/></svg>`,
    tags: ["dove", "bird", "peace", "christian"],
  },
  {
    id: "elem-lamp",
    name: "Traditional Lamp",
    category: "elements",
    subcategory: "traditional",
    type: "svg",
    content: `<svg viewBox="0 0 60 100" xmlns="http://www.w3.org/2000/svg"><g fill="#D4AF37"><ellipse cx="30" cy="85" rx="20" ry="5"/><rect x="26" y="40" width="8" height="45" rx="2"/><ellipse cx="30" cy="40" rx="15" ry="8"/><path d="M25 40 Q30 10 35 40" fill="#FF8C00" opacity="0.7"/><path d="M27 40 Q30 20 33 40" fill="#FFD700" opacity="0.8"/><circle cx="30" cy="25" r="3" fill="#FFF" opacity="0.5"/></g></svg>`,
    tags: ["lamp", "diya", "traditional", "indian"],
  },
  {
    id: "elem-crown",
    name: "Royal Crown",
    category: "elements",
    subcategory: "luxury",
    type: "svg",
    content: `<svg viewBox="0 0 100 70" xmlns="http://www.w3.org/2000/svg"><path d="M10 55 L10 30 L25 40 L40 20 L50 35 L60 20 L75 40 L90 30 L90 55Z" fill="#D4AF37"/><rect x="10" y="55" width="80" height="10" rx="2" fill="#D4AF37"/><g fill="#722F37"><circle cx="25" cy="45" r="3"/><circle cx="50" cy="40" r="3"/><circle cx="75" cy="45" r="3"/></g><g fill="#E5C76B" opacity="0.5"><circle cx="40" cy="58" r="2"/><circle cx="50" cy="58" r="2"/><circle cx="60" cy="58" r="2"/></g></svg>`,
    tags: ["crown", "royal", "luxury"],
  },
  {
    id: "elem-jasmine",
    name: "Jasmine String",
    category: "elements",
    subcategory: "flowers",
    type: "svg",
    content: `<svg viewBox="0 0 40 200" xmlns="http://www.w3.org/2000/svg"><line x1="20" y1="0" x2="20" y2="200" stroke="#9DC183" stroke-width="1.5"/><g fill="#FFFDD0" stroke="#E8E0C0" stroke-width="0.5"><circle cx="20" cy="15" r="7"/><circle cx="20" cy="35" r="7"/><circle cx="20" cy="55" r="7"/><circle cx="20" cy="75" r="7"/><circle cx="20" cy="95" r="7"/><circle cx="20" cy="115" r="7"/><circle cx="20" cy="135" r="7"/><circle cx="20" cy="155" r="7"/><circle cx="20" cy="175" r="7"/><circle cx="20" cy="195" r="7"/></g><g fill="#D4AF37" opacity="0.5"><circle cx="20" cy="15" r="2"/><circle cx="20" cy="35" r="2"/><circle cx="20" cy="55" r="2"/><circle cx="20" cy="75" r="2"/><circle cx="20" cy="95" r="2"/><circle cx="20" cy="115" r="2"/><circle cx="20" cy="135" r="2"/><circle cx="20" cy="155" r="2"/><circle cx="20" cy="175" r="2"/><circle cx="20" cy="195" r="2"/></g></svg>`,
    tags: ["jasmine", "string", "indian", "flowers"],
  },
  {
    id: "elem-floral-corner",
    name: "Floral Corner",
    category: "elements",
    subcategory: "flowers",
    type: "svg",
    content: `<svg viewBox="0 0 150 150" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#B76E79" stroke-width="1.5"><path d="M10 140 Q10 10 140 10" opacity="0.3"/><path d="M20 130 Q20 20 130 20" opacity="0.2"/></g><g fill="#B76E79" opacity="0.6"><circle cx="15" cy="120" r="8"/><circle cx="25" cy="100" r="6"/><circle cx="40" cy="85" r="8"/><circle cx="60" cy="70" r="6"/><circle cx="75" cy="55" r="8"/><circle cx="95" cy="45" r="6"/><circle cx="115" cy="30" r="8"/><circle cx="130" cy="20" r="6"/></g><g fill="#9DC183" opacity="0.4"><ellipse cx="20" cy="110" rx="4" ry="8" transform="rotate(-30 20 110)"/><ellipse cx="50" cy="78" rx="4" ry="8" transform="rotate(-45 50 78)"/><ellipse cx="85" cy="50" rx="4" ry="8" transform="rotate(-60 85 50)"/><ellipse cx="122" cy="25" rx="4" ry="8" transform="rotate(-70 122 25)"/></g></svg>`,
    tags: ["floral", "corner", "decoration"],
  },
  {
    id: "elem-floral-divider",
    name: "Floral Divider",
    category: "elements",
    subcategory: "flowers",
    type: "svg",
    content: `<svg viewBox="0 0 300 50" xmlns="http://www.w3.org/2000/svg"><line x1="0" y1="25" x2="120" y2="25" stroke="#D4AF37" stroke-width="1"/><line x1="180" y1="25" x2="300" y2="25" stroke="#D4AF37" stroke-width="1"/><g fill="#B76E79"><circle cx="150" cy="25" r="10"/><circle cx="135" cy="18" r="5"/><circle cx="165" cy="18" r="5"/><circle cx="135" cy="32" r="5"/><circle cx="165" cy="32" r="5"/></g><circle cx="150" cy="25" r="4" fill="#D4AF37"/><g fill="#9DC183" opacity="0.5"><ellipse cx="125" cy="22" rx="4" ry="8" transform="rotate(30 125 22)"/><ellipse cx="175" cy="22" rx="4" ry="8" transform="rotate(-30 175 22)"/></g></svg>`,
    tags: ["floral", "divider", "separator"],
  },
  {
    id: "elem-ornament-1",
    name: "Gold Ornament",
    category: "elements",
    subcategory: "luxury",
    type: "svg",
    content: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#D4AF37" stroke-width="1.5" transform="translate(50,50)"><path d="M0-30 Q15-15 0 0 Q-15-15 0-30"/><path d="M30 0 Q15 15 0 0 Q15-15 30 0"/><path d="M0 30 Q-15 15 0 0 Q15 15 0 30"/><path d="M-30 0 Q-15-15 0 0 Q-15 15-30 0"/></g><circle cx="50" cy="50" r="8" fill="#D4AF37" opacity="0.3"/><circle cx="50" cy="50" r="3" fill="#D4AF37"/></svg>`,
    tags: ["ornament", "gold", "decorative"],
  },
];

// ========================================
// NAME PLATES
// ========================================
export const NAME_PLATES: AssetItem[] = [
  {
    id: "np-royal-1",
    name: "Royal Banner",
    category: "nameplates",
    subcategory: "royal",
    type: "svg",
    content: `<svg viewBox="0 0 400 80" xmlns="http://www.w3.org/2000/svg"><path d="M20 10 L380 10 L400 40 L380 70 L20 70 L0 40Z" fill="#722F37"/><path d="M30 15 L370 15 L388 40 L370 65 L30 65 L12 40Z" fill="none" stroke="#D4AF37" stroke-width="1.5"/><path d="M25 20 L375 20 L390 40 L375 60 L25 60 L10 40Z" fill="#722F37" opacity="0.5"/></svg>`,
    tags: ["royal", "banner", "red"],
  },
  {
    id: "np-gold-1",
    name: "Gold Name Plate",
    category: "nameplates",
    subcategory: "gold",
    type: "svg",
    content: `<svg viewBox="0 0 400 70" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="5" width="380" height="60" rx="5" fill="#D4AF37" opacity="0.9"/><rect x="15" y="10" width="370" height="50" rx="3" fill="none" stroke="#FFF" stroke-width="1" opacity="0.4"/><rect x="20" y="15" width="360" height="40" rx="2" fill="none" stroke="#FFF" stroke-width="0.5" opacity="0.2"/></svg>`,
    tags: ["gold", "plate", "elegant"],
  },
  {
    id: "np-floral-1",
    name: "Floral Name Plate",
    category: "nameplates",
    subcategory: "floral",
    type: "svg",
    content: `<svg viewBox="0 0 400 80" xmlns="http://www.w3.org/2000/svg"><rect x="30" y="10" width="340" height="60" rx="30" fill="rgba(183,110,121,0.15)"/><rect x="35" y="15" width="330" height="50" rx="25" fill="none" stroke="#B76E79" stroke-width="1"/><g fill="#B76E79" opacity="0.5"><circle cx="40" cy="40" r="10"/><circle cx="360" cy="40" r="10"/></g><g fill="#9DC183" opacity="0.4"><ellipse cx="30" cy="35" rx="4" ry="8" transform="rotate(-20 30 35)"/><ellipse cx="370" cy="35" rx="4" ry="8" transform="rotate(20 370 35)"/></g></svg>`,
    tags: ["floral", "soft", "pink"],
  },
  {
    id: "np-christian-1",
    name: "Christian Name Plate",
    category: "nameplates",
    subcategory: "christian",
    type: "svg",
    content: `<svg viewBox="0 0 400 80" xmlns="http://www.w3.org/2000/svg"><path d="M30 10 L370 10 L390 40 L370 70 L30 70 L10 40Z" fill="#722F37" opacity="0.85"/><path d="M35 15 L365 15 L383 40 L365 65 L35 65 L17 40Z" fill="none" stroke="#D4AF37" stroke-width="1"/><g fill="#D4AF37" opacity="0.6"><rect x="193" y="18" width="4" height="16" rx="1"/><rect x="187" y="23" width="16" height="4" rx="1"/><rect x="193" y="48" width="4" height="16" rx="1"/><rect x="187" y="53" width="16" height="4" rx="1"/></g></svg>`,
    tags: ["christian", "banner", "cross"],
  },
  {
    id: "np-modern-1",
    name: "Modern Minimal Plate",
    category: "nameplates",
    subcategory: "modern",
    type: "svg",
    content: `<svg viewBox="0 0 400 70" xmlns="http://www.w3.org/2000/svg"><rect x="20" y="10" width="360" height="50" rx="25" fill="rgba(26,26,46,0.05)"/><rect x="25" y="15" width="350" height="40" rx="20" fill="none" stroke="#1a1a2e" stroke-width="1.5"/></svg>`,
    tags: ["modern", "minimal", "clean"],
  },
  {
    id: "np-traditional-1",
    name: "Traditional Plate",
    category: "nameplates",
    subcategory: "traditional",
    type: "svg",
    content: `<svg viewBox="0 0 400 80" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="5" width="380" height="70" rx="3" fill="#D4AF37" opacity="0.15"/><rect x="15" y="10" width="370" height="60" rx="2" fill="none" stroke="#D4AF37" stroke-width="2"/><rect x="20" y="15" width="360" height="50" rx="1" fill="none" stroke="#D4AF37" stroke-width="0.5" opacity="0.5"/><g fill="#D4AF37" opacity="0.4"><polygon points="10,40 20,30 20,50"/><polygon points="390,40 380,30 380,50"/></g></svg>`,
    tags: ["traditional", "gold", "classic"],
  },
];

// ========================================
// ICONS
// ========================================
export const ICONS: AssetItem[] = [
  {
    id: "icon-location",
    name: "Location",
    category: "icons",
    type: "svg",
    content: `<svg viewBox="0 0 24 24" fill="none" stroke="#B76E79" stroke-width="2" xmlns="http://www.w3.org/2000/svg"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg>`,
    tags: ["location", "map", "pin"],
  },
  {
    id: "icon-phone",
    name: "Phone",
    category: "icons",
    type: "svg",
    content: `<svg viewBox="0 0 24 24" fill="none" stroke="#B76E79" stroke-width="2" xmlns="http://www.w3.org/2000/svg"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"/></svg>`,
    tags: ["phone", "call", "contact"],
  },
  {
    id: "icon-whatsapp",
    name: "WhatsApp",
    category: "icons",
    type: "svg",
    content: `<svg viewBox="0 0 24 24" fill="#25D366" xmlns="http://www.w3.org/2000/svg"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>`,
    tags: ["whatsapp", "social", "message"],
  },
  {
    id: "icon-calendar",
    name: "Calendar",
    category: "icons",
    type: "svg",
    content: `<svg viewBox="0 0 24 24" fill="none" stroke="#B76E79" stroke-width="2" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    tags: ["calendar", "date", "schedule"],
  },
  {
    id: "icon-clock",
    name: "Clock",
    category: "icons",
    type: "svg",
    content: `<svg viewBox="0 0 24 24" fill="none" stroke="#B76E79" stroke-width="2" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    tags: ["clock", "time"],
  },
  {
    id: "icon-email",
    name: "Email",
    category: "icons",
    type: "svg",
    content: `<svg viewBox="0 0 24 24" fill="none" stroke="#B76E79" stroke-width="2" xmlns="http://www.w3.org/2000/svg"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`,
    tags: ["email", "mail", "contact"],
  },
  {
    id: "icon-church",
    name: "Church",
    category: "icons",
    type: "svg",
    content: `<svg viewBox="0 0 80 80" fill="none" stroke="#722F37" stroke-width="2" xmlns="http://www.w3.org/2000/svg"><path d="M40 5 L40 20"/><path d="M33 12 L47 12"/><path d="M15 45 L40 20 L65 45"/><rect x="15" y="45" width="50" height="30"/><rect x="33" y="55" width="14" height="20" rx="7" ry="7"/><path d="M15 45 L5 50 L5 75 L15 75"/><path d="M65 45 L75 50 L75 75 L65 75"/></svg>`,
    tags: ["church", "christian", "building"],
  },
  {
    id: "icon-temple",
    name: "Temple",
    category: "icons",
    type: "svg",
    content: `<svg viewBox="0 0 80 80" fill="none" stroke="#D4AF37" stroke-width="2" xmlns="http://www.w3.org/2000/svg"><path d="M40 5 L50 20 L30 20Z" fill="#D4AF37" opacity="0.3"/><rect x="20" y="20" width="40" height="5"/><rect x="15" y="25" width="50" height="5"/><line x1="20" y1="30" x2="20" y2="65"/><line x1="35" y1="30" x2="35" y2="65"/><line x1="45" y1="30" x2="45" y2="65"/><line x1="60" y1="30" x2="60" y2="65"/><rect x="10" y="65" width="60" height="5"/><rect x="35" y="50" width="10" height="15"/></svg>`,
    tags: ["temple", "hindu", "building"],
  },
  {
    id: "icon-mosque",
    name: "Mosque",
    category: "icons",
    type: "svg",
    content: `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#2E7D32" stroke-width="2"><path d="M20 55 Q20 25 40 15 Q60 25 60 55"/><rect x="15" y="55" width="50" height="20"/><rect x="35" y="60" width="10" height="15" rx="5"/><line x1="10" y1="75" x2="70" y2="75"/><path d="M40 5 L40 15"/><path d="M38 5 Q40 2 42 5"/></g></svg>`,
    tags: ["mosque", "muslim", "building"],
  },
  {
    id: "icon-camera",
    name: "Camera",
    category: "icons",
    type: "svg",
    content: `<svg viewBox="0 0 24 24" fill="none" stroke="#B76E79" stroke-width="2" xmlns="http://www.w3.org/2000/svg"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
    tags: ["camera", "photo"],
  },
  {
    id: "icon-map",
    name: "Map",
    category: "icons",
    type: "svg",
    content: `<svg viewBox="0 0 24 24" fill="none" stroke="#B76E79" stroke-width="2" xmlns="http://www.w3.org/2000/svg"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>`,
    tags: ["map", "navigation"],
  },
  {
    id: "icon-rings",
    name: "Wedding Rings",
    category: "icons",
    type: "svg",
    content: `<svg viewBox="0 0 24 24" fill="none" stroke="#D4AF37" stroke-width="1.5" xmlns="http://www.w3.org/2000/svg"><circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/></svg>`,
    tags: ["rings", "wedding"],
  },
];

// ========================================
// SHAPES
// ========================================
export const SHAPES: AssetItem[] = [
  {
    id: "shape-rect",
    name: "Rectangle",
    category: "shapes",
    type: "svg",
    content: `<svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="5" width="190" height="140" rx="5" fill="#B76E79" opacity="0.3" stroke="#B76E79" stroke-width="2"/></svg>`,
    tags: ["rectangle", "basic"],
  },
  {
    id: "shape-circle",
    name: "Circle",
    category: "shapes",
    type: "svg",
    content: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><circle cx="100" cy="100" r="95" fill="#D4AF37" opacity="0.2" stroke="#D4AF37" stroke-width="2"/></svg>`,
    tags: ["circle", "basic"],
  },
  {
    id: "shape-triangle",
    name: "Triangle",
    category: "shapes",
    type: "svg",
    content: `<svg viewBox="0 0 200 180" xmlns="http://www.w3.org/2000/svg"><polygon points="100,5 195,175 5,175" fill="#722F37" opacity="0.2" stroke="#722F37" stroke-width="2"/></svg>`,
    tags: ["triangle", "basic"],
  },
  {
    id: "shape-star",
    name: "Star",
    category: "shapes",
    type: "svg",
    content: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><polygon points="100,10 127,75 195,80 143,125 158,192 100,158 42,192 57,125 5,80 73,75" fill="#D4AF37" opacity="0.3" stroke="#D4AF37" stroke-width="2"/></svg>`,
    tags: ["star", "basic"],
  },
  {
    id: "shape-heart",
    name: "Heart",
    category: "shapes",
    type: "svg",
    content: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><path d="M100 180 C40 120 0 80 0 50 C0 20 30 0 60 0 C80 0 96 10 100 30 C104 10 120 0 140 0 C170 0 200 20 200 50 C200 80 160 120 100 180Z" fill="#B76E79" opacity="0.3" stroke="#B76E79" stroke-width="2"/></svg>`,
    tags: ["heart", "love"],
  },
  {
    id: "shape-hexagon",
    name: "Hexagon",
    category: "shapes",
    type: "svg",
    content: `<svg viewBox="0 0 200 180" xmlns="http://www.w3.org/2000/svg"><polygon points="50,5 150,5 195,90 150,175 50,175 5,90" fill="#9DC183" opacity="0.2" stroke="#9DC183" stroke-width="2"/></svg>`,
    tags: ["hexagon", "polygon"],
  },
  {
    id: "shape-diamond",
    name: "Diamond",
    category: "shapes",
    type: "svg",
    content: `<svg viewBox="0 0 150 200" xmlns="http://www.w3.org/2000/svg"><polygon points="75,5 145,100 75,195 5,100" fill="#D4AF37" opacity="0.2" stroke="#D4AF37" stroke-width="2"/></svg>`,
    tags: ["diamond", "rhombus"],
  },
  {
    id: "shape-line",
    name: "Line",
    category: "shapes",
    type: "svg",
    content: `<svg viewBox="0 0 200 10" xmlns="http://www.w3.org/2000/svg"><line x1="0" y1="5" x2="200" y2="5" stroke="#1a1a2e" stroke-width="2"/></svg>`,
    tags: ["line", "divider"],
  },
];

// ========================================
// BACKGROUNDS
// ========================================
export const BACKGROUNDS: AssetItem[] = [
  {
    id: "bg-cream",
    name: "Cream Solid",
    category: "backgrounds",
    subcategory: "solid",
    type: "gradient",
    content: "#FFFDD0",
    tags: ["cream", "solid", "light"],
  },
  {
    id: "bg-ivory",
    name: "Ivory Solid",
    category: "backgrounds",
    subcategory: "solid",
    type: "gradient",
    content: "#FFFFF0",
    tags: ["ivory", "solid", "light"],
  },
  {
    id: "bg-blush",
    name: "Blush Pink",
    category: "backgrounds",
    subcategory: "solid",
    type: "gradient",
    content: "#FFF0F3",
    tags: ["blush", "pink", "solid"],
  },
  {
    id: "bg-white",
    name: "Pure White",
    category: "backgrounds",
    subcategory: "solid",
    type: "gradient",
    content: "#FFFFFF",
    tags: ["white", "clean"],
  },
  {
    id: "bg-rose-gradient",
    name: "Rose Gold Gradient",
    category: "backgrounds",
    subcategory: "gradient",
    type: "gradient",
    content: "linear-gradient(135deg, #FFECD2 0%, #FCB69F 100%)",
    tags: ["rose", "gold", "gradient"],
  },
  {
    id: "bg-luxury-dark",
    name: "Luxury Dark",
    category: "backgrounds",
    subcategory: "dark",
    type: "gradient",
    content: "linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)",
    tags: ["dark", "luxury", "navy"],
  },
  {
    id: "bg-gold-shimmer",
    name: "Gold Shimmer",
    category: "backgrounds",
    subcategory: "gradient",
    type: "gradient",
    content: "linear-gradient(135deg, #F5E6CA 0%, #D4AF37 50%, #F5E6CA 100%)",
    tags: ["gold", "shimmer", "gradient"],
  },
  {
    id: "bg-sage-green",
    name: "Sage Green",
    category: "backgrounds",
    subcategory: "gradient",
    type: "gradient",
    content: "linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 100%)",
    tags: ["sage", "green", "gradient"],
  },
  {
    id: "bg-burgundy",
    name: "Burgundy Elegant",
    category: "backgrounds",
    subcategory: "gradient",
    type: "gradient",
    content: "linear-gradient(135deg, #722F37 0%, #4A0E1C 100%)",
    tags: ["burgundy", "dark", "elegant"],
  },
  {
    id: "bg-champagne",
    name: "Champagne",
    category: "backgrounds",
    subcategory: "gradient",
    type: "gradient",
    content: "linear-gradient(135deg, #F7E7CE 0%, #E8D5B7 100%)",
    tags: ["champagne", "warm", "gradient"],
  },
  {
    id: "bg-lavender",
    name: "Lavender Dreams",
    category: "backgrounds",
    subcategory: "gradient",
    type: "gradient",
    content: "linear-gradient(135deg, #E8DEF8 0%, #D0BCFF 100%)",
    tags: ["lavender", "purple", "gradient"],
  },
  {
    id: "bg-sunset",
    name: "Sunset Rose",
    category: "backgrounds",
    subcategory: "gradient",
    type: "gradient",
    content: "linear-gradient(135deg, #FFE0E6 0%, #FECDD3 50%, #FFB6C1 100%)",
    tags: ["sunset", "rose", "pink"],
  },
  {
    id: "bg-marble-white",
    name: "Marble White",
    category: "backgrounds",
    subcategory: "texture",
    type: "gradient",
    content: "linear-gradient(135deg, #FAFAFA 0%, #F0F0F0 25%, #FAFAFA 50%, #E8E8E8 75%, #FAFAFA 100%)",
    tags: ["marble", "white", "texture"],
  },
  {
    id: "bg-navy-gold",
    name: "Navy & Gold",
    category: "backgrounds",
    subcategory: "dark",
    type: "gradient",
    content: "linear-gradient(135deg, #0D1B2A 0%, #1B2838 50%, #1a1a2e 100%)",
    tags: ["navy", "dark", "elegant"],
  },
  {
    id: "bg-dusty-rose",
    name: "Dusty Rose",
    category: "backgrounds",
    subcategory: "gradient",
    type: "gradient",
    content: "linear-gradient(135deg, #F4D7DA 0%, #DCAE96 100%)",
    tags: ["dusty", "rose", "warm"],
  },
];

// ========================================
// COMBINED EXPORTS
// ========================================

export function getAllAssets(): AssetItem[] {
  return [...FRAMES, ...BORDERS, ...ELEMENTS, ...NAME_PLATES, ...ICONS, ...SHAPES, ...BACKGROUNDS];
}

export function getAssetsByCategory(category: string): AssetItem[] {
  return getAllAssets().filter((a) => a.category === category);
}

export function getAssetsBySubcategory(category: string, subcategory: string): AssetItem[] {
  return getAllAssets().filter((a) => a.category === category && a.subcategory === subcategory);
}

export function searchAssets(query: string): AssetItem[] {
  const q = query.toLowerCase();
  return getAllAssets().filter(
    (a) =>
      a.name.toLowerCase().includes(q) ||
      a.tags?.some((t) => t.toLowerCase().includes(q)) ||
      a.category.toLowerCase().includes(q) ||
      a.subcategory?.toLowerCase().includes(q)
  );
}
