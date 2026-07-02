"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronRight, ArrowRight, Mail } from "lucide-react";
import Image from "next/image";

import type { Variants } from "framer-motion";

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 32 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

interface Article {
  id: number;
  title: string;
  category: string;
  date: string;
  excerpt: string;
  img: string;
  slug: string;
}

const articles: Article[] = [
  {
    id: 1,
    title: "How to Create the Perfect Wedding Website",
    category: "Wedding Website",
    date: "June 1, 2026",
    excerpt:
      "Your wedding website is the digital home for your big day. Learn how to design one that impresses guests from the first click.",
    img: "https://images.unsplash.com/photo-1544592812-70b91e9f4544?w=600&q=80",
    slug: "create-perfect-wedding-website",
  },
  {
    id: 2,
    title: "Best Tamil Wedding Invitation Wording Ideas",
    category: "Tamil Weddings",
    date: "May 28, 2026",
    excerpt:
      "Craft Tamil wedding invitations that honor tradition while sounding warm, modern and welcoming to all guests.",
    img: "https://images.unsplash.com/photo-1522037628263-fb7a3c316bc8?w=600&q=80",
    slug: "tamil-wedding-invitation-wording",
  },
  {
    id: 3,
    title: "Why QR Code Invitations Are the Future",
    category: "Technology",
    date: "May 22, 2026",
    excerpt:
      "QR codes make sharing invitations effortless. Discover why couples worldwide are embracing digital-first wedding invites.",
    img: "https://images.unsplash.com/photo-1542152862-2f3b90fdb48e?w=600&q=80",
    slug: "qr-code-invitations-future",
  },
  {
    id: 4,
    title: "Muslim Wedding Invitation Etiquette Guide",
    category: "Muslim Weddings",
    date: "May 18, 2026",
    excerpt:
      "From Bismillah openings to Walima invitations — a complete guide to Islamic wedding invitation traditions and wording.",
    img: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=600&q=80",
    slug: "muslim-wedding-invitation-etiquette",
  },
  {
    id: 5,
    title: "Christian Wedding Invitation Wording Ideas",
    category: "Christian",
    date: "May 15, 2026",
    excerpt:
      "Beautiful, heartfelt Christian wedding invitation wording examples that blend faith, love and elegance seamlessly.",
    img: "https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?w=600&q=80",
    slug: "christian-wedding-invitation-wording",
  },
  {
    id: 6,
    title: "How to Send Bulk WhatsApp Wedding Invitations",
    category: "WhatsApp",
    date: "May 10, 2026",
    excerpt:
      "A step-by-step guide to sending personalized wedding invitations to hundreds of guests in just a few minutes via WhatsApp.",
    img: "https://images.unsplash.com/photo-1544592812-70b91e9f4544?w=600&q=80",
    slug: "bulk-whatsapp-wedding-invitations",
  },
  {
    id: 7,
    title: "Engagement Ceremony Invitation Guide",
    category: "Engagement",
    date: "May 5, 2026",
    excerpt:
      "Everything you need to know about engagement invitation wording, design, and sharing — for a memorable roka ceremony.",
    img: "https://images.unsplash.com/photo-1522037628263-fb7a3c316bc8?w=600&q=80",
    slug: "engagement-ceremony-invitation-guide",
  },
  {
    id: 8,
    title: "Save the Date Cards: Everything You Need to Know",
    category: "Save the Date",
    date: "April 28, 2026",
    excerpt:
      "When to send them, what to include, and the best digital formats — your complete save the date guide for 2026 weddings.",
    img: "https://images.unsplash.com/photo-1542152862-2f3b90fdb48e?w=600&q=80",
    slug: "save-the-date-cards-guide",
  },
  {
    id: 9,
    title: "Baby Shower Invitation Ideas for 2026",
    category: "Baby Shower",
    date: "April 20, 2026",
    excerpt:
      "From whimsical themes to minimalist elegance — the best baby shower invitation ideas and wording for the new year.",
    img: "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?w=600&q=80",
    slug: "baby-shower-invitation-ideas-2026",
  },
];

const categoryColors: Record<string, string> = {
  "Wedding Website": "bg-violet-100 text-violet-600",
  "Tamil Weddings": "bg-amber-100 text-amber-600",
  Technology: "bg-blue-100 text-blue-600",
  "Muslim Weddings": "bg-emerald-100 text-emerald-600",
  Christian: "bg-sky-100 text-sky-600",
  WhatsApp: "bg-green-100 text-green-600",
  Engagement: "bg-pink-100 text-pink-600",
  "Save the Date": "bg-orange-100 text-orange-600",
  "Baby Shower": "bg-rose-100 text-rose-600",
};

function ArticleCard({ article }: { article: Article }) {
  const colorClass =
    categoryColors[article.category] ?? "bg-pink-100 text-pink-600";
  return (
    <motion.article
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true }}
      variants={fadeUp}
      className="group bg-white rounded-2xl overflow-hidden border border-pink-100 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 flex flex-col"
    >
      <div className="relative w-full aspect-[16/9] overflow-hidden">
        <Image
          src={article.img}
          alt={article.title}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
          sizes="(max-width: 768px) 100vw, 33vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
      </div>
      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center justify-between mb-3">
          <span
            className={`text-xs font-semibold px-3 py-1 rounded-full ${colorClass}`}
          >
            {typeof article.category === "string" ? article.category : (article.category as any)?.name ?? ""}
          </span>
          <span className="text-xs text-gray-400">{article.date}</span>
        </div>
        <h3
          className="font-bold text-base leading-snug mb-2 group-hover:text-pink-500 transition-colors"
          style={{ fontFamily: "var(--font-heading)" }}
        >
          {article.title}
        </h3>
        <p className="text-gray-500 text-xs leading-relaxed flex-1 mb-4">
          {article.excerpt}
        </p>
        <Link
          href={`/blog/${article.slug}`}
          className="inline-flex items-center gap-1 text-pink-500 font-semibold text-xs hover:gap-2 transition-all duration-200"
        >
          Read More <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </motion.article>
  );
}

export default function BlogPage() {
  return (
    <div className="min-h-screen bg-[#fffaf8] text-[#2b2b2b]">
      {/* ── Navbar ── */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-pink-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/">
            <Image
              src="/logo.png"
              alt="WishMe Invites"
              width={160}
              height={54}
              className="h-14 w-auto object-contain"
            />
          </Link>
          <nav className="flex items-center gap-6 text-sm font-medium">
            <Link href="/" className="hover:text-pink-500 transition-colors">
              Home
            </Link>
            <Link
              href="/templates"
              className="hover:text-pink-500 transition-colors"
            >
              Templates
            </Link>
            <Link
              href="/templates"
              className="bg-gradient-to-r from-pink-500 to-orange-400 text-white px-4 py-1.5 rounded-full text-sm font-semibold shadow hover:opacity-90 transition"
            >
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-pink-50 via-[#fffaf8] to-orange-50 py-20 px-4">
        <div className="absolute -top-32 -left-32 w-80 h-80 bg-pink-200 rounded-full opacity-20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-80 h-80 bg-orange-200 rounded-full opacity-20 blur-3xl pointer-events-none" />
        <div className="relative max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 bg-white border border-pink-200 text-pink-600 text-sm font-semibold px-4 py-1.5 rounded-full shadow-sm mb-6"
          >
            ✨ Wedding Inspiration Hub
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl md:text-6xl font-bold mb-5"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            Wedding{" "}
            <span className="bg-gradient-to-r from-pink-500 to-orange-400 bg-clip-text text-transparent">
              Inspiration
            </span>{" "}
            &amp; Tips
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg text-gray-500 max-w-xl mx-auto"
          >
            Discover wedding trends, invitation ideas and celebration tips from
            our experts.
          </motion.p>
        </div>
      </section>

      {/* ── FEATURED ARTICLE ── */}
      <section className="py-14 px-4 bg-white">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            custom={0}
            className="mb-6 flex items-center gap-3"
          >
            <span className="text-pink-500 font-semibold text-sm uppercase tracking-widest">
              Featured
            </span>
            <div className="h-px flex-1 bg-pink-100" />
          </motion.div>

          <motion.article
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            custom={1}
            className="group grid grid-cols-1 md:grid-cols-2 gap-0 bg-white border border-pink-100 rounded-3xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-400"
          >
            <div className="relative w-full aspect-[4/3] md:aspect-auto min-h-[280px] overflow-hidden">
              <Image
                src="https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800&q=80"
                alt="Top 10 Hindu Wedding Invitation Trends"
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
                sizes="(max-width: 768px) 100vw, 50vw"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
            </div>
            <div className="p-8 md:p-10 flex flex-col justify-center">
              <div className="flex items-center gap-3 mb-4">
                <span className="bg-gradient-to-r from-pink-500 to-orange-400 text-white text-xs font-bold px-3 py-1 rounded-full">
                  🔥 Trending
                </span>
                <span className="text-xs text-gray-400">May 10, 2026</span>
              </div>
              <h2
                className="text-2xl md:text-3xl font-bold leading-snug mb-4 group-hover:text-pink-500 transition-colors"
                style={{ fontFamily: "var(--font-heading)" }}
              >
                Top 10 Hindu Wedding Invitation Trends for 2026
              </h2>
              <p className="text-gray-500 text-sm leading-relaxed mb-6">
                From intricate mandala patterns to modern minimalist designs —
                explore the top Hindu wedding invitation styles couples are
                loving this year. Featuring real-world examples, color palettes
                and wording tips.
              </p>
              <Link
                href="/blog/hindu-wedding-invitation-trends-2026"
                className="inline-flex items-center gap-2 bg-gradient-to-r from-pink-500 to-orange-400 text-white px-6 py-2.5 rounded-full font-semibold text-sm shadow hover:opacity-90 transition self-start"
              >
                Read Article <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.article>
        </div>
      </section>

      {/* ── ARTICLES GRID ── */}
      <section className="py-14 px-4 bg-[#fffaf8]">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            custom={0}
            className="flex items-center gap-3 mb-10"
          >
            <span className="text-pink-500 font-semibold text-sm uppercase tracking-widest">
              Latest Articles
            </span>
            <div className="h-px flex-1 bg-pink-100" />
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {articles.map((article, i) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        </div>
      </section>

      {/* ── NEWSLETTER ── */}
      <section className="py-20 px-4">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={fadeUp}
          custom={0}
          className="max-w-3xl mx-auto bg-gradient-to-r from-pink-500 to-orange-400 rounded-3xl p-10 text-center text-white shadow-2xl"
        >
          <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <Mail className="w-7 h-7 text-white" />
          </div>
          <h2
            className="text-3xl md:text-4xl font-bold mb-3"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            Get Wedding Tips in Your Inbox
          </h2>
          <p className="text-pink-100 mb-8 text-base">
            Join 12,000+ couples receiving expert wedding advice, trends, and
            invitation ideas every week.
          </p>
          <form
            className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
            onSubmit={(e) => e.preventDefault()}
          >
            <input
              type="email"
              placeholder="Enter your email address"
              className="flex-1 px-5 py-3.5 rounded-full text-[#2b2b2b] text-sm font-medium outline-none focus:ring-2 focus:ring-white/60 shadow-inner"
            />
            <button
              type="submit"
              className="bg-white text-pink-500 px-6 py-3.5 rounded-full font-bold text-sm hover:bg-pink-50 hover:scale-105 transition-all shadow"
            >
              Subscribe
            </button>
          </form>
          <p className="text-pink-200 text-xs mt-4">
            No spam, unsubscribe anytime. 💌
          </p>
        </motion.div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-white border-t border-pink-100 py-8 px-4 text-center text-sm text-gray-400">
        <p>© {new Date().getFullYear()} WishMe Invites. All rights reserved.</p>
        <div className="flex justify-center gap-6 mt-3 text-xs">
          <Link href="/" className="hover:text-pink-500 transition-colors">
            Home
          </Link>
          <Link
            href="/templates"
            className="hover:text-pink-500 transition-colors"
          >
            Templates
          </Link>
          <Link
            href="/whatsapp-invites"
            className="hover:text-pink-500 transition-colors"
          >
            WhatsApp
          </Link>
          <Link href="/rsvp" className="hover:text-pink-500 transition-colors">
            RSVP
          </Link>
        </div>
      </footer>
    </div>
  );
}
