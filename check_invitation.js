// Diagnose invitation pdKFyJGpGv directly from Firestore
const { initializeApp } = require('firebase/app');
const { getFirestore, doc, getDoc } = require('firebase/firestore');

const app = initializeApp({
  projectId:         "wedding-i",
  apiKey:            "AIzaSyDXi18niJ3Y22K4d5meTHfNGiw7eKVULMs",
  authDomain:        "wedding-i.firebaseapp.com",
  appId:             "1:142252643071:web:df0f03ad6dc86440f6b2ca",
});
const db = getFirestore(app);

async function main() {
  const invId = 'pdKFyJGpGv';
  console.log('Fetching invitation:', invId);
  const snap = await getDoc(doc(db, 'invitations', invId));

  if (!snap.exists()) {
    console.log('❌ NOT FOUND in Firestore');
    return;
  }

  const data = snap.data();
  const rawJson = data.canvasJson;

  let parsed;
  try {
    parsed = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
  } catch (e) {
    console.log('❌ canvasJson is INVALID JSON:', e.message);
    return;
  }

  console.log('\n=== INVITATION ===');
  console.log('templateId  :', data.templateId);
  console.log('canvasWidth :', data.canvasWidth, '| canvasHeight:', data.canvasHeight);
  console.log('background  :', parsed?.background ?? '(none set)');

  const objs = parsed?.objects ?? [];
  console.log('\nObjects:', objs.length, 'total');

  let emptyImgs = 0;
  objs.forEach((o, i) => {
    if (o.type === 'image') {
      const src = String(o.src || '');
      const kb  = Math.round(src.length * 0.75 / 1024);
      const isEmpty = src.length < 20;
      if (isEmpty) emptyImgs++;
      console.log(`  [${i}] IMAGE | name=${o.name || 'n/a'} | src=${isEmpty ? '❌ EMPTY' : `✅ ${kb}KB`} | ${src.slice(0,50)}`);
    } else if (o.type === 'textbox' || o.type === 'text') {
      const txt = String(o.text || '').replace(/\n/g,' ').slice(0,40);
      console.log(`  [${i}] TEXT  | "${txt}" | font=${o.fontFamily} size=${o.fontSize}`);
    } else {
      console.log(`  [${i}] ${o.type} | name=${o.name || 'n/a'}`);
    }
  });

  const docSizeKB = Math.round(JSON.stringify(data).length * 0.75 / 1024);
  console.log('\n=== SUMMARY ===');
  console.log('Doc size    :', docSizeKB, 'KB (Firestore limit: 1024KB)');
  console.log('Empty images:', emptyImgs, '(these will show as blank on card)');
  if (docSizeKB > 900) console.log('⚠️  WARNING: Doc is very close to Firestore 1MB limit!');
  if (emptyImgs > 0)   console.log('⚠️  WARNING: Some images have empty src — they will be invisible!');
}

main().catch(e => console.error('Error:', e.message));
