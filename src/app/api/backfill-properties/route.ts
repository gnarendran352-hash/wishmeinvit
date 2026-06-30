import { NextResponse } from "next/server";
import { initializeApp, getApps } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

// Initialize Firebase Admin if not already initialized
if (!getApps().length) {
  // Use ADC or explicit config if needed. For now, we assume local emulation or default credentials
  // Warning: in production, you'd need the service account key here.
  // We'll try default initialization first
  try {
    initializeApp();
  } catch (e) {
    console.error("Firebase admin init failed", e);
  }
}

const db = getFirestore();

async function generateNextPropertyId(category: string): Promise<string> {
  const cat = (category || "").toLowerCase();
  let prefix = "WMI";
  if (cat.includes("wedding"))    prefix = "WMI-WI";
  else if (cat.includes("house") || cat.includes("warm")) prefix = "WMI-HI";
  else if (cat.includes("baby shower")) prefix = "WMI-BSI";
  else if (cat.includes("ear piercing")) prefix = "WMI-EPI";
  else if (cat.includes("birthday"))  prefix = "WMI-BI";
  else if (cat.includes("sashti") || cat.includes("shasti")) prefix = "WMI-SI";
  else if (cat.includes("engagement")) prefix = "WMI-EI";
  else if (cat.includes("birth announcement")) prefix = "WMI-BAI";
  else if (cat.includes("naming")) prefix = "WMI-NCI";
  else if (cat.includes("half saree")) prefix = "WMI-HSI";
  else if (cat.includes("arangetram")) prefix = "WMI-ARI";
  else if (cat.includes("reception")) prefix = "WMI-RI";
  else if (cat.includes("save")) prefix = "WMI-SD";
  else prefix = "WMI-XX"; // fallback
  const counterRef = db.collection("settings").doc("propertyCounters");
  
  try {
    const nextSeq = await db.runTransaction(async (transaction) => {
      const docSnap = await transaction.get(counterRef);
      let newCount = 1;
      if (!docSnap.exists) {
        transaction.set(counterRef, { [prefix]: 1 });
      } else {
        const data = docSnap.data() || {};
        newCount = (data[prefix] || 0) + 1;
        transaction.update(counterRef, { [prefix]: newCount });
      }
      return newCount;
    });
    const suffix = nextSeq.toString().padStart(3, "0");
    return prefix + "-" + suffix;
  } catch (error) {
    console.error("Property ID generation failed: ", error);
    return prefix + "-R" + Math.floor(Math.random() * 1000).toString().padStart(3, "0");
  }
}


export async function GET(req: Request) {
  try {
    // Check for a secret key to prevent unauthorized access
    const { searchParams } = new URL(req.url);
    if (searchParams.get("secret") !== "wmi-backfill-secret") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const templatesRef = db.collection("templates");
    const snap = await templatesRef.get();
    let updatedCount = 0;
    let skippedCount = 0;

    for (const docSnap of snap.docs) {
      const data = docSnap.data();
      if (!data.propertyId) {
        const newPropertyId = await generateNextPropertyId(data.category);
        await docSnap.ref.update({
          propertyId: newPropertyId
        });
        updatedCount++;
      } else {
        skippedCount++;
      }
    }

    return NextResponse.json({
      success: true,
      message: `Backfill complete. Updated ${updatedCount} templates. Skipped ${skippedCount} templates.`,
    });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
