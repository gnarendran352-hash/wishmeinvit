/**
 * Read card/invitation data from Firestore to diagnose white background issue
 * Run: node check-card.mjs tS3bxZl61d
 */
import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc, collection, getDocs, query, where, limit } from "firebase/firestore";

const firebaseConfig = {
  projectId:         "wish-me-invites",
  apiKey:            "AIzaSyDXi18niJ3Y22K4d5meTHfNGiw7eKVULMs",
  authDomain:        "wish-me-invites.firebaseapp.com",
};

const app = initializeApp(firebaseConfig);
const db  = getFirestore(app);

const cardId = process.argv[2] || "tS3bxZl61d";

async function main() {
  console.log(`\n🔍 Reading card: ${cardId}\n`);

  // Try invitations collection
  let invSnap = await getDoc(doc(db, "invitations", cardId));
  if (!invSnap.exists()) {
    // Try cards collection
    invSnap = await getDoc(doc(db, "cards", cardId));
  }

  if (!invSnap.exists()) {
    console.log("❌ Card not found in 'invitations' or 'cards' collections");
    process.exit(1);
  }

  const data = invSnap.data();
  console.log("📋 Card data keys:", Object.keys(data).join(", "));
  console.log("📋 templateId:", data.templateId || data.template || "(none)");
  console.log("📋 userId:", data.userId || data.uid || "(none)");
  
  // Check canvas JSON for images
  const canvasJson = data.canvasJson || data.fabricJson || data.canvas;
  if (canvasJson) {
    const json = typeof canvasJson === "string" ? JSON.parse(canvasJson) : canvasJson;
    const objects = json.objects || [];
    console.log(`\n🖼️  Canvas objects: ${objects.length}`);
    
    let imageCount = 0;
    objects.forEach((obj, i) => {
      if (obj.type === "image" || obj.type === "Image") {
        imageCount++;
        const src = obj.src || obj.source || "";
        const isSupabase = src.includes("supabase");
        const isBase64 = src.startsWith("data:");
        const isDataURL = isBase64;
        
        console.log(`\n  Image #${imageCount} (obj ${i}):`);
        console.log(`    Type source: ${isSupabase ? "Supabase URL" : isBase64 ? "base64 data URL" : "other URL"}`);
        if (isSupabase) {
          console.log(`    URL: ${src.substring(0, 80)}...`);
        } else if (isBase64) {
          const mimeMatch = src.match(/^data:([^;]+)/);
          console.log(`    MIME: ${mimeMatch ? mimeMatch[1] : "unknown"}`);
          console.log(`    Size: ${Math.round(src.length / 1024)}KB`);
        }
        console.log(`    Position: left=${obj.left}, top=${obj.top}`);
        console.log(`    Size: w=${obj.width}, h=${obj.height}`);
      }
    });
    
    if (imageCount === 0) {
      console.log("  No image objects found in canvas");
    }
    
    console.log(`\n📋 Canvas background: ${json.background || json.backgroundColor || "(none)"}`);
  } else {
    console.log("\n⚠️  No canvas JSON found in card data");
    console.log("Full data:", JSON.stringify(data, null, 2).substring(0, 500));
  }

  process.exit(0);
}

main().catch(e => { console.error("Error:", e.message); process.exit(1); });
