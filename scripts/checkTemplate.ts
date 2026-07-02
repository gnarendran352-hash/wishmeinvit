import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc } from "firebase/firestore";
import fs from "fs";

const firebaseConfig = {
  projectId:         "wish-me-invites",

  authDomain:        "wish-me-invites.firebaseapp.com",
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
