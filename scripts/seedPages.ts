import { config } from "dotenv";
import { resolve } from "path";
config({ path: resolve(process.cwd(), ".env.local") });
config({ path: resolve(process.cwd(), ".env") }); // Fallback

import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc, serverTimestamp } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const pages = [
  { slug: "about-us", title: "About Us" },
  { slug: "contact-us", title: "Contact Us" },
  { slug: "privacy-policy", title: "Privacy Policy" },
  { slug: "terms-and-conditions", title: "Terms & Conditions" },
  { slug: "refund-policy", title: "Refund Policy" },
  { slug: "faq", title: "FAQ" },
  { slug: "pricing", title: "Pricing" }
];

async function seed() {
  console.log("Seeding CMS Pages...");
  for (const page of pages) {
    const pageRef = doc(db, "cms_pages", page.slug);
    await setDoc(pageRef, {
      title: page.title,
      slug: page.slug,
      type: "static",
      status: "published",
      blocks: [
        {
          id: "header-1",
          type: "heading",
          visible: true,
          order: 0,
          content: { text: page.title, level: "h1" }
        },
        {
          id: "para-1",
          type: "paragraph",
          visible: true,
          order: 1,
          content: { text: "This is a placeholder for the " + page.title + " page. You can edit this in the Admin Panel." }
        }
      ],
      seoTitle: page.title + " | Wish Me Invites",
      seoDescription: "Learn more about " + page.title,
      seoKeywords: "",
      ogImage: "",
      canonicalUrl: "",
      robots: "index, follow",
      viewCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      publishedAt: serverTimestamp(),
      deletedAt: null
    }, { merge: true });
    console.log("Created/Updated page: " + page.title);
  }
  console.log("Done seeding pages!");
  process.exit(0);
}

seed().catch(console.error);
