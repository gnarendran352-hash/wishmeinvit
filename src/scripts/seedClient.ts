import { initializeApp, getApps } from "firebase/app";
import { getFirestore, collection, addDoc, getDocs, query, where, updateDoc, doc, serverTimestamp } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "dummy-api-key",
  projectId: "demo-project",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const db = getFirestore(app);

// Use emulator
import { connectFirestoreEmulator } from "firebase/firestore";
connectFirestoreEmulator(db, "127.0.0.1", 8080);

const seedPages = async () => {
  const pagesCol = collection(db, "pages");

  const homeBlocks = [
    {
      id: "block-hero",
      type: "hero",
      order: 1,
      visibility: "all",
      settings: {
        heading: "Create Stunning Invitations",
        subheading: "Beautiful digital invitations for your special moments",
        buttonText: "Explore Templates",
        buttonUrl: "/templates",
      }
    },
    {
      id: "block-trending",
      type: "dynamic-trending",
      order: 2,
      visibility: "all",
      settings: {
        limit: 4
      }
    },
    {
      id: "block-features",
      type: "features",
      order: 3,
      visibility: "all",
      settings: {
        heading: "Why Choose Wish Me Invites?"
      },
      items: [
        { title: "Custom Domain", description: "(yourname.wishmeinvites.com)" },
        { title: "Photo Gallery", description: "Beautiful memories" },
        { title: "RSVP & Guest List", description: "Easy guest management" },
        { title: "Event Schedule", description: "Keep everyone updated" }
      ]
    },
    {
      id: "block-categories",
      type: "dynamic-categories",
      order: 4,
      visibility: "all",
      settings: {}
    },
    {
      id: "block-faq",
      type: "faq",
      order: 5,
      visibility: "all",
      settings: {
        heading: "Frequently Asked Questions"
      },
      items: [
        { question: "How do I customize my digital invitation?", answer: "Once you select a template, use our easy Canva-style editor to change text, fonts, colors, and upload your own photos." },
        { question: "Can I send the invitations via WhatsApp?", answer: "Yes! After downloading your invitation as a high-quality image, share it directly via WhatsApp, email, or any messaging platform." }
      ]
    }
  ];

  const homePage = {
    title: "Home",
    internalName: "Home",
    slug: "home",
    systemRoute: "/",
    pageType: "system",
    status: "published",
    metaTitle: "Wish Me Invites | Digital Invitations",
    metaDescription: "Create stunning digital invitations.",
    content: "", // Legacy
    blocks: homeBlocks,
    isProtected: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const aboutUsPage = {
    title: "About Us",
    internalName: "About Us",
    slug: "about-us",
    systemRoute: "/about-us",
    pageType: "marketing",
    status: "published",
    metaTitle: "About Us | Wish Me Invites",
    metaDescription: "Learn more about Wish Me Invites.",
    content: "",
    blocks: [
      {
        id: "block-about-rich",
        type: "rich-text",
        order: 1,
        visibility: "all",
        content: "<h2>About WishMe Invites</h2><p>Welcome to WishMe Invites, your number one source for all things digital invitations.</p>"
      }
    ],
    isProtected: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  // Check if Home exists
  const homeQuery = query(pagesCol, where("slug", "==", "home"));
  const homeSnap = await getDocs(homeQuery);
  if (homeSnap.empty) {
    await addDoc(pagesCol, homePage);
    console.log("Seeded Home page.");
  } else {
    await updateDoc(doc(db, "pages", homeSnap.docs[0].id), { blocks: homeBlocks });
    console.log("Updated Home page blocks.");
  }

  // Check if About Us exists
  const aboutQuery = query(pagesCol, where("slug", "==", "about-us"));
  const aboutSnap = await getDocs(aboutQuery);
  if (aboutSnap.empty) {
    await addDoc(pagesCol, aboutUsPage);
    console.log("Seeded About Us page.");
  } else {
    await updateDoc(doc(db, "pages", aboutSnap.docs[0].id), { blocks: aboutUsPage.blocks });
    console.log("Updated About Us blocks.");
  }

  console.log("Seeding complete.");
  process.exit(0);
};

seedPages().catch(console.error);
