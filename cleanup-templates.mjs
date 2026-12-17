/**
 * WISH ME INVITES — Firestore Template Cleanup Script
 * 
 * Lists ALL templates in Firestore, shows their names + IDs,
 * then deletes any that match "purple", "gold", or "illustrated"
 * (the old white-background template that needs re-uploading).
 * 
 * Run: node cleanup-templates.mjs
 */

import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, deleteDoc, doc } from "firebase/firestore";

const firebaseConfig = {
  projectId:         "wedding-i",
  appId:             "1:142252643071:web:df0f03ad6dc86440f6b2ca",
  apiKey:            "AIzaSyDXi18niJ3Y22K4d5meTHfNGiw7eKVULMs",
  authDomain:        "wedding-i.firebaseapp.com",
  messagingSenderId: "142252643071",
};

const app = initializeApp(firebaseConfig);
const db  = getFirestore(app);

async function main() {
  console.log("\n🔍 Fetching all templates from Firestore...\n");

  const snap = await getDocs(collection(db, "templates"));

  if (snap.empty) {
    console.log("✅ No templates found in Firestore.\n");
    process.exit(0);
  }

  console.log(`Found ${snap.size} template(s):\n`);

  const toDelete = [];

  snap.forEach((docSnap) => {
    const data = docSnap.data();
    const name = (data.name || "").toLowerCase();
    const id   = docSnap.id;

    const isOld = name.includes("purple")
               || name.includes("gold")
               || name.includes("illustrated")
               || name.includes("wedding invitation");

    console.log(`  ${isOld ? "🗑️ " : "✅ "} [${id}] "${data.name || "(no name)"}"`
              + (isOld ? "  ← WILL DELETE" : ""));

    if (isOld) toDelete.push({ id, name: data.name });
  });

  if (toDelete.length === 0) {
    console.log("\n✅ No old Purple/Gold templates found. Nothing to delete.\n");
    process.exit(0);
  }

  console.log(`\n🗑️  Deleting ${toDelete.length} old template(s)...\n`);

  for (const { id, name } of toDelete) {
    try {
      await deleteDoc(doc(db, "templates", id));
      console.log(`  ✅ Deleted: [${id}] "${name}"`);
    } catch (err) {
      console.error(`  ❌ Failed to delete [${id}]:`, err.message);
    }
  }

  console.log("\n✅ Cleanup complete! Re-upload your PPTX from Admin → Templates.\n");
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Script failed:", err);
  process.exit(1);
});
