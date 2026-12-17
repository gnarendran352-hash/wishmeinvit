import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc } from "firebase/firestore";
import fs from "fs";

const firebaseConfig = {
  projectId:         "wedding-i",
  appId:             "1:142252643071:web:df0f03ad6dc86440f6b2ca",
  apiKey:            "AIzaSyDXi18niJ3Y22K4d5meTHfNGiw7eKVULMs",
  authDomain:        "wedding-i.firebaseapp.com",
  messagingSenderId: "142252643071",
  measurementId:     "G-5WG677KTSX",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function check() {
  const docRef = doc(db, "invitations", "UGfS8sUb6n");
  const snap = await getDoc(docRef);
  if (snap.exists()) {
    fs.writeFileSync("temp_invitation.json", JSON.stringify(snap.data(), null, 2));
    console.log("Saved to temp_invitation.json");
  } else {
    console.log("Document not found");
  }
  process.exit(0);
}
check();
