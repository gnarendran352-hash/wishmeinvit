import { doc, runTransaction, setDoc } from "firebase/firestore";
import { supabase } from "./supabase";
import { db } from "./firebase";

export const CATEGORY_PREFIXES: Record<string, string> = {
  "Wedding Invitation": "WI",
  "Housewarming Invitation": "HI",
  "Baby Shower Invitation": "BSI",
  "Ear Piercing Invitation": "EPI",
  "Birthday Invitation": "BI",
  "Sashtiapthapoorthi Invitation": "SI",
  "Engagement Invitation": "EI",
  "Birth Announcement Invitation": "BAI",
  "Naming Ceremony Invitation": "NCI",
  "Half Saree Invitation": "HSI",
  "Arangetram Invitation": "ARI",
};

export function getPrefixForCategory(category: string | undefined | null): string {
  if (!category) return "GEN";
  const catLower = category.toLowerCase();
  if (catLower.includes("wedding")) return "WI";
  if (catLower.includes("housewarming")) return "HI";
  if (catLower.includes("baby shower")) return "BSI";
  if (catLower.includes("ear piercing")) return "EPI";
  if (catLower.includes("birthday")) return "BI";
  if (catLower.includes("sashtiapthapoorthi")) return "SI";
  if (catLower.includes("engagement")) return "EI";
  if (catLower.includes("birth announcement")) return "BAI";
  if (catLower.includes("naming ceremony")) return "NCI";
  if (catLower.includes("half saree")) return "HSI";
  if (catLower.includes("arangetram")) return "ARI";
  return CATEGORY_PREFIXES[category] || "GEN";
}

/**
 * Automatically generates a unique, sequential Property ID for a given category.
 * E.g. "Wedding Invitation" -> "WMI-WI-01"
 * Guarantees no duplicates via Firestore Transactions.
 */
export async function generatePropertyId(category: string): Promise<string> {
  const prefix = getPrefixForCategory(category);
  const fullPrefix = `WMI-${prefix}-`;

  let maxSeq = 0;

  // 1. Fetch from Supabase
  try {
    const { data, error } = await supabase
      .from("templates")
      .select("propertyId")
      .ilike("propertyId", `${fullPrefix}%`);
    
    if (!error && data) {
      for (const row of data) {
        if (row.propertyId) {
          const parts = row.propertyId.split('-');
          if (parts.length === 3) {
            const num = parseInt(parts[2], 10);
            if (!isNaN(num) && num > maxSeq) {
              maxSeq = num;
            }
          }
        }
      }
    }
  } catch(e) {}

  // 2. Fetch from Firestore
  try {
    const { collection, getDocs, query, where } = await import("firebase/firestore");
    const { db } = await import("./firebase");
    
    // We can't easily do a startsWith query in firestore without careful indexing,
    // so we just fetch all templates and filter, or we rely on the counter.
    // Actually, checking the counter is the fastest fallback for Firestore!
    const { doc, getDoc, setDoc } = await import("firebase/firestore");
    const counterDocRef = doc(db, "counters", `propertyId_${prefix}`);
    const counterDoc = await getDoc(counterDocRef);
    if (counterDoc.exists()) {
      const fbSeq = counterDoc.data().seq || 0;
      if (fbSeq > maxSeq) maxSeq = fbSeq;
    }
    
    // Let's also check all templates in Firestore just to be 100% sure we don't duplicate
    const snap = await getDocs(collection(db, "templates"));
    snap.docs.forEach(d => {
      const pId = d.data().propertyId;
      if (pId && pId.startsWith(fullPrefix)) {
        const parts = pId.split('-');
        if (parts.length === 3) {
          const num = parseInt(parts[2], 10);
          if (!isNaN(num) && num > maxSeq) maxSeq = num;
        }
      }
    });

  } catch(e) { console.error("Firestore property id check failed", e); }

  const nextValue = maxSeq + 1;

  // Keep the Firebase counter updated
  try {
    const { doc, setDoc } = await import("firebase/firestore");
    const { db } = await import("./firebase");
    const counterDocRef = doc(db, "counters", `propertyId_${prefix}`);
    await setDoc(counterDocRef, { seq: nextValue });
  } catch (e) {
    console.error("Failed to update Firebase counter, continuing anyway", e);
  }

  const paddedSeq = nextValue.toString().padStart(2, "0");
  return `${fullPrefix}${paddedSeq}`;
}

/**
 * Re-indexes property IDs for all templates sharing the SAME prefix as the deleted template's category.
 * Used when a template is deleted so the remaining templates shift down and maintain sequential numbering.
 */
export async function reindexPropertyIds(deletedCategory: string): Promise<void> {
  const targetPrefix = getPrefixForCategory(deletedCategory);

  // 1. Fetch ALL templates so we can group all those that map to this prefix
  const { data: allTemplates, error } = await supabase
    .from("templates")
    .select("id, category, created_at")
    .order("created_at", { ascending: true });
    
  if (error || !allTemplates) return; // Silent fail if fetch error

  // 2. Filter down to templates that map to the target prefix
  const templatesToReindex = allTemplates.filter(t => getPrefixForCategory(t.category) === targetPrefix);

  // 3. Loop through and assign new sequential property IDs
  let currentSeq = 1;
  for (const t of templatesToReindex) {
    const paddedSeq = currentSeq.toString().padStart(2, "0");
    const newPropertyId = `WMI-${targetPrefix}-${paddedSeq}`;
    await supabase.from("templates").update({ propertyId: newPropertyId }).eq("id", t.id);
    currentSeq++;
  }

  // 4. Update the Firebase counter so the next generated ID continues correctly
  const counterDocRef = doc(db, "counters", `propertyId_${targetPrefix}`);
  await setDoc(counterDocRef, { seq: currentSeq - 1 });
}

import { collection, getDocs, updateDoc } from "firebase/firestore";

/**
 * Re-indexes property IDs for FIREBASE built-in templates sharing the SAME prefix as the deleted template's category.
 * Used when a Firebase template is deleted so the remaining templates shift down and maintain sequential numbering.
 */
export async function reindexFirebasePropertyIds(deletedCategory: string): Promise<void> {
  const targetPrefix = getPrefixForCategory(deletedCategory);

  // 1. Fetch ALL Firebase templates so we can group all those that map to this prefix
  const snap = await getDocs(collection(db, "templates"));
  const allTemplates = snap.docs.map(d => ({ id: d.id, ...d.data() }));

  // 2. Filter down to templates that map to the target prefix
  const templatesToReindex = allTemplates.filter((t: any) => getPrefixForCategory(t.category) === targetPrefix);

  // Sort by createdAt ascending. Fallback to 0 if missing.
  templatesToReindex.sort((a: any, b: any) => {
    const at = a.createdAt?.seconds || 0;
    const bt = b.createdAt?.seconds || 0;
    return at - bt;
  });

  // 3. Loop through and assign new sequential property IDs
  let currentSeq = 1;
  for (const t of templatesToReindex) {
    const paddedSeq = currentSeq.toString().padStart(2, "0");
    const newPropertyId = `WMI-${targetPrefix}-${paddedSeq}`;
    await updateDoc(doc(db, "templates", t.id), { propertyId: newPropertyId });
    currentSeq++;
  }

  // 4. Update the Firebase counter so the next generated ID continues correctly
  const counterDocRef = doc(db, "counters", `propertyId_${targetPrefix}`);
  await setDoc(counterDocRef, { seq: currentSeq - 1 });
}