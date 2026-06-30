import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display, Cormorant_Garamond, Great_Vibes, Lora } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const greatVibes = Great_Vibes({
  variable: "--font-great-vibes",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#722F37",
};

export const metadata: Metadata = {
  title: {
    default: "Wish me Invites – Create Stunning Digital Wedding Invitations",
    template: "%s | Wish me Invites",
  },
  description:
    "Design beautiful digital wedding invitations in minutes. 20+ premium templates, Canva-style editor, Google Maps QR codes, and instant WhatsApp sharing. Free, no login required.",
  keywords: [
    "wedding invitation",
    "wedding card maker",
    "digital invitation",
    "wedding template",
    "WhatsApp wedding invite",
    "QR code wedding",
    "free wedding card",
    "online invitation maker",
    "Indian wedding card",
    "Wish me Invites",
    "wishmeinvites",
  ],
  authors: [{ name: "Wish me Invites" }],
  creator: "Wish me Invites",
  metadataBase: new URL("https://www.wishmeinvites.com"),
  openGraph: {
    title: "Wish me Invites – Create Stunning Digital Wedding Invitations",
    description:
      "Design beautiful wedding invitations with premium templates, a powerful editor, and instant WhatsApp sharing. Free. No signup.",
    type: "website",
    siteName: "Wish me Invites",
    locale: "en_US",
    url: "https://www.wishmeinvites.com",
  },
  twitter: {
    card: "summary_large_image",
    title: "Wish me Invites – Create Stunning Digital Wedding Invitations",
    description:
      "Design beautiful wedding invitations with premium templates, a powerful editor, and instant WhatsApp sharing.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${playfair.variable} ${cormorant.variable} ${greatVibes.variable} ${lora.variable} h-full antialiased`}
    >
      <head>
        <meta charSet="utf-8" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.2/css/all.min.css" />
      </head>
      <body
        className="min-h-full flex flex-col"
        style={{ fontFamily: "var(--font-inter)" }}
      >
        {children}
      </body>
    </html>
  );
}
