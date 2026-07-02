/**
 * upload-template.mjs
 * Uploads a local PNG image to Firestore as a published template.
 * Uses sharp for image resizing/compression (preserves PNG transparency).
 * Run: node scripts/upload-template.mjs
 */

import { initializeApp } from "firebase/app";
import { getFirestore, collection, doc, setDoc, serverTimestamp } from "firebase/firestore";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import sharp from "sharp";


const firebaseConfig = {
  projectId:         "wish-me-invites",
  appId:             "1:142252643071:web:df0f03ad6dc86440f6b2ca",
  apiKey:            "AIzaSyDXi18niJ3Y22K4d5meTHfNGiw7eKVULMs",
  authDomain:        "wish-me-invites.firebaseapp.com",
  messagingSenderId: "142252643071",
};

const app = initializeApp(firebaseConfig);
const db  = getFirestore(app);

// ── Config ──────────────────────────────────────────────────────
const IMAGE_PATH      = "C:/Users/gnare/Downloads/ChatGPT Image Jun 18, 2026, 06_22_59 PM.png";
const TEMPLATE_NAME   = "Lotus & Swan Floral";
const TEMPLATE_CAT    = "wedding";
const CANVAS_W        = 1080;
const CANVAS_H        = 1440;
const IS_OVERLAY      = false;   // solid white background image (not transparent)
// ────────────────────────────────────────────────────────────────

async function resizeToPng(inputPath, maxPx) {
  const meta = await sharp(inputPath).metadata();
  const scale = Math.min(1, maxPx / Math.max(meta.width, meta.height));
  const w = Math.round(meta.width  * scale);
  const h = Math.round(meta.height * scale);

  const buf = await sharp(inputPath)
    .resize(w, h, { fit: "fill" })
    .png({ compressionLevel: 9, effort: 10 })
    .toBuffer();

  // Return COMPRESSED dimensions (actual pixels in the PNG) — used for Fabric.js width/height
  return { base64: `data:image/png;base64,${buf.toString("base64")}`, w, h };
}

async function resizeToJpeg(inputPath, maxPx, quality = 75) {
  const meta = await sharp(inputPath).metadata();
  const scale = Math.min(1, maxPx / Math.max(meta.width, meta.height));
  const w = Math.round(meta.width  * scale);
  const h = Math.round(meta.height * scale);

  const buf = await sharp(inputPath)
    .resize(w, h, { fit: "fill" })
    // flatten white bg so JPEG has no black areas from alpha
    .flatten({ background: { r: 255, g: 255, b: 255 } })
    .jpeg({ quality })
    .toBuffer();

  return `data:image/jpeg;base64,${buf.toString("base64")}`;
}

async function main() {
  console.log("📷  Source:", IMAGE_PATH);

  // -- Canvas image: try PNG sizes until under 600 KB (base64) ----
  let canvasBase64 = "";
  let origW = 0, origH = 0;
  for (const maxPx of [900, 700, 550, 420, 300]) {
    console.log(`🗜️   Trying PNG ${maxPx}px…`);
    const res = await resizeToPng(IMAGE_PATH, maxPx);
    origW = res.w; origH = res.h;
    const kb = Math.round(res.base64.length / 1024);
    console.log(`     → ${kb} KB`);
    if (kb <= 600) { canvasBase64 = res.base64; break; }
  }
  if (!canvasBase64) throw new Error("Could not compress image under 600 KB");

  // -- Thumbnail: JPEG 300px ----------------------------------------
  console.log("🖼️   Creating JPEG thumbnail…");
  const thumbBase64 = await resizeToJpeg(IMAGE_PATH, 300, 72);
  console.log(`     → ${Math.round(thumbBase64.length / 1024)} KB`);

  // -- Build Fabric.js canvas JSON ----------------------------------
  const imgObj = {
    type:          "image",
    version:       "6.0.0",
    originX:       "left",
    originY:       "top",
    left:          0,
    top:           0,
    width:         origW,
    height:        origH,
    scaleX:        CANVAS_W / origW,
    scaleY:        CANVAS_H / origH,
    opacity:       1,
    visible:       true,
    src:           canvasBase64,
    crossOrigin:   "anonymous",
    selectable:    IS_OVERLAY,
    evented:       IS_OVERLAY,
    name:          IS_OVERLAY ? "overlay" : "background",
    lockMovementX: !IS_OVERLAY,
    lockMovementY: !IS_OVERLAY,
    hasControls:   IS_OVERLAY,
    hasBorders:    IS_OVERLAY,
  };

  const canvasJSON = JSON.stringify({
    version:    "6.0.0",
    width:      CANVAS_W,
    height:     CANVAS_H,
    background: "#FFFFFF",   // Fabric.js v6 uses 'background', NOT 'backgroundColor'
    objects:    [imgObj],
  });

  console.log(`📐  Canvas JSON: ${Math.round(canvasJSON.length / 1024)} KB`);
  if (canvasJSON.length > 900_000) {
    throw new Error(`Canvas JSON too large for Firestore: ${Math.round(canvasJSON.length / 1024)} KB`);
  }

  // -- Upload to Firestore ------------------------------------------
  console.log("🔐  Signing in…");
  const auth = getAuth(app);
  await signInWithEmailAndPassword(auth, "gnarendran352@gmail.com", "Naren@2007");
  console.log("✅  Signed in!");

  console.log("☁️   Uploading to Firestore…");
  const ref = doc(collection(db, "templates"));
  await setDoc(ref, {
    name:            TEMPLATE_NAME,
    category:        TEMPLATE_CAT,
    canvasJSON,
    thumbnailBase64: thumbBase64,
    canvasWidth:     CANVAS_W,
    canvasHeight:    CANVAS_H,
    status:          "published",
    isPremium:       false,
    price:           0,
    currency:        "INR",
    tags:            ["floral", "lotus", "swan", "wedding", "watercolor"],
    usageCount:      0,
    viewCount:       0,
    createdAt:       serverTimestamp(),
    updatedAt:       serverTimestamp(),
  });

  console.log(`\n✅  Done! Template ID: ${ref.id}`);
    console.log(`🔗  Editor:    https://wish-me-invites.web.app/editor/${ref.id}`);
    console.log(`🔗  Templates: https://wish-me-invites.web.app/templates`);
  process.exit(0);
}

main().catch(e => { console.error("❌ Error:", e.message); process.exit(1); });
