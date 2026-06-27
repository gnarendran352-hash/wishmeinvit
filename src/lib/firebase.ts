/* ========================================
   WISH ME INVITES - FIREBASE CONFIGURATION
   Firestore + Auth only (no Storage)
   ======================================== */

import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore }                    from "firebase/firestore";
import { getAuth }                         from "firebase/auth";

const firebaseConfig = {
  projectId:         "wedding-i",
  appId:             "1:142252643071:web:df0f03ad6dc86440f6b2ca",
  apiKey:            "AIzaSyDXi18niJ3Y22K4d5meTHfNGiw7eKVULMs",
  authDomain:        "wedding-i.firebaseapp.com",
  messagingSenderId: "142252643071",
  measurementId:     "G-5WG677KTSX",
};

// Singleton pattern — safe for Next.js hot-reload
export const app  = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const db   = getFirestore(app);
export const auth = getAuth(app);
export default app;
