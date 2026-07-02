import * as admin from "firebase-admin";
import { getFirestore } from "firebase-admin/firestore";
import * as fs from "fs";
import * as path from "path";

// Initialize Firebase Admin
if (!(admin as any).apps?.length) {
  admin.initializeApp({ projectId: "wish-me-invites" });
}
const db = getFirestore();

const seedPages = async () => {
  const pagesCol = db.collection("pages");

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
    createdAt: new Date(),
    updatedAt: new Date(),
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
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  // Check if Home exists
  const homeQuery = await pagesCol.where("slug", "==", "home").get();
  if (homeQuery.empty) {
    await pagesCol.add(homePage);
    console.log("Seeded Home page.");
  } else {
    await pagesCol.doc(homeQuery.docs[0].id).update({ blocks: homeBlocks });
    console.log("Updated Home page blocks.");
  }

  // Check if About Us exists
  const aboutQuery = await pagesCol.where("slug", "==", "about-us").get();
  if (aboutQuery.empty) {
    await pagesCol.add(aboutUsPage);
    console.log("Seeded About Us page.");
  } else {
    await pagesCol.doc(aboutQuery.docs[0].id).update({ blocks: aboutUsPage.blocks });
    console.log("Updated About Us blocks.");
  }

  console.log("Seeding complete.");
};

seedPages().catch(console.error);
