import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, getDoc } from "firebase/firestore";

const app = initializeApp({
  projectId: "wedding-i",
  apiKey: "AIzaSyDXi18niJ3Y22K4d5meTHfNGiw7eKVULMs",
  authDomain: "wedding-i.firebaseapp.com",
});
const db = getFirestore(app);

async function main() {
  // List all templates
  console.log("=== TEMPLATES IN FIRESTORE ===");
  const tmplSnap = await getDocs(collection(db, "templates"));
  const userTemplates = [];
  tmplSnap.forEach(d => {
    const t = d.data();
    const isBuiltin = /^wedding-/.test(d.id);
    if (!isBuiltin) {
      const tj = typeof t.canvasJSON === "string" ? JSON.parse(t.canvasJSON) : t.canvasJSON;
      const minTop = Math.min(...(tj?.objects||[]).map(o => typeof o.top === "number" ? o.top : 0));
      const imgObjs = (tj?.objects||[]).filter(o => o.type === "image" || o.type === "Image");
      const mimes = [...new Set(imgObjs.map(o => (o.src?.match(/^data:([^;]+)/)||[])[1]||"").filter(Boolean))];
      userTemplates.push({
        id: d.id, name: t.name,
        cw: t.canvasWidth, ch: t.canvasHeight,
        jw: tj?.width, jh: tj?.height,
        minTop, imgCount: imgObjs.length, mimes: mimes.join(","),
        createdAt: t.createdAt?.toDate?.()?.toISOString() || "?"
      });
    }
  });
  if (userTemplates.length === 0) {
    console.log("No user-uploaded templates found!");
  } else {
    userTemplates.forEach(t => {
      console.log(`  [${t.id}] "${t.name}" | canvas=${t.cw}x${t.ch} | json=${t.jw}x${t.jh} | minTop=${t.minTop} | imgs=${t.imgCount} mimes=${t.mimes}`);
    });
  }

  // Inspect card OJOh2LZB7E
  console.log("\n=== CARD OJOh2LZB7E ===");
  const invSnap = await getDoc(doc(db, "invitations", "OJOh2LZB7E"));
  if (invSnap.exists()) {
    const d = invSnap.data();
    const json = typeof d.canvasJson === "string" ? JSON.parse(d.canvasJson) : d.canvasJson;
    const objs = json?.objects || [];
    const minTop = Math.min(...objs.map(o => typeof o.top === "number" ? o.top : 0));
    const imgs = objs.filter(o => o.type === "Image" || o.type === "image");
    const mimes = [...new Set(imgs.map(o => (o.src?.match(/^data:([^;]+)/)||[])[1]||""))];
    console.log(`templateId: ${d.templateId}`);
    console.log(`canvasWidth: ${d.canvasWidth}, canvasHeight: ${d.canvasHeight}`);
    console.log(`json.width: ${json?.width}, json.height: ${json?.height}`);
    console.log(`Objects: ${objs.length}, minTop: ${minTop}`);
    console.log(`Image formats: ${mimes.join(", ")}`);
    // Show key positions
    objs.slice(0,6).forEach((o,i) => {
      const disp = `${Math.round((o.width||0)*(o.scaleX||1))}x${Math.round((o.height||0)*(o.scaleY||1))}`;
      console.log(`  [${i}] ${o.type} pos=(${Math.round(o.left)},${Math.round(o.top)}) disp=${disp} name="${o.name||""}"`);
    });
  }
  process.exit(0);
}
main().catch(e => { console.error(e.message); process.exit(1); });
