import * as admin from "firebase-admin";
import * as fs from "fs";
import * as path from "path";

async function main() {
  if (!(admin as any).apps?.length) {
    admin.initializeApp();
  }
  const db = (admin as any).firestore();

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
      const nextSeq = await db.runTransaction(async (transaction: any) => {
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

  const templatesRef = db.collection("templates");
  const snap = await templatesRef.get();
  let updatedCount = 0;
  let skippedCount = 0;

  const report = {
    timestamp: new Date().toISOString(),
    totalScanned: snap.docs.length,
    updatedCount,
    skippedCount,
    details: [] as any[]
  };

  for (const docSnap of snap.docs) {
    const data = docSnap.data();
    if (!data.propertyId) {
      const newPropertyId = await generateNextPropertyId(data.category);
      await docSnap.ref.update({
        propertyId: newPropertyId
      });
      updatedCount++;
      report.details.push({ id: docSnap.id, action: "generated", propertyId: newPropertyId });
      console.log(`Updated ${docSnap.id} with ${newPropertyId}`);
    } else {
      skippedCount++;
      report.details.push({ id: docSnap.id, action: "skipped", propertyId: data.propertyId });
    }
  }

  report.updatedCount = updatedCount;
  report.skippedCount = skippedCount;

  const reportPath = path.join(process.cwd(), "property_id_migration_report.json");
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), "utf8");

  console.log(`Backfill complete. Updated ${updatedCount} templates. Skipped ${skippedCount} templates.`);
  console.log(`Report saved to ${reportPath}`);
  process.exit(0);
}

main().catch(console.error);
