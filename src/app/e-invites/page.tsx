"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Mail,
  Globe,
  Edit3,
  Download,
  QrCode,
  MessageCircle,
  Link as LinkIcon,
  Shield,
  ArrowRight,
  Sparkles,
} from "lucide-react";

const features = [
  {
    icon: Mail,
    title: "Instant Delivery",
    desc: "Guests receive your invite the moment you share it",
  },
  {
    icon: Globe,
    title: "Eco-Friendly",
    desc: "Go paperless and save thousands of sheets of paper",
  },
  {
    icon: Edit3,
    title: "Easy to Edit",
    desc: "Change names, dates and venue anytime, even after sharing",
  },
  {
    icon: Download,
    title: "HD Download",
    desc: "Download as high-resolution PNG for WhatsApp or print",
  },
  {
    icon: QrCode,
    title: "QR Code Venue",
    desc: "Auto-generated QR code links directly to venue on Maps",
  },
  {
    icon: MessageCircle,
    title: "WhatsApp Bulk Send",
    desc: "Upload CSV and send to hundreds of guests at once",
  },
  {
    icon: LinkIcon,
    title: "Shareable Link",
    desc: "One permanent URL your guests can open on any device",
  },
  {
    icon: Shield,
    title: "No Login Needed",
    desc: "No sign-up required — start designing in seconds",
  },
];

const categories = [
  { label: "Engagement", emoji: "ðŸ’–" },
  { label: "House Warming", emoji: "ðŸ¡" },
  { label: "Baby Shower", emoji: "ðŸ¼" },
  { label: "Birthday", emoji: "🎂" },
  { label: "Naming Ceremony", emoji: "🌸" },
];

const steps = [
  {
    step: "01",
    title: "Choose Template",
    desc: "Browse 100+ beautifully crafted invitation designs across every occasion.",
    icon: "🎨",
  },
  {
    step: "02",
    title: "Customize Online",
    desc: "Add names, photos, dates and venue details with our easy online editor.",
    icon: "✏️",
  },
  {
    step: "03",
    title: "Share Instantly",
    desc: "Send via WhatsApp, email or a permanent shareable link in one click.",
    icon: "🚀",
  },
];

export default function EInvitesPage() {
  return (
    <div className="min-h-screen" style={{ background: "#fffaf8", color: "#2b2b2b" }}>
      {/* Sticky Navbar */}
      <nav className="sticky top-0 z-50 backdrop-blur-md border-b border-pink-100"
        style={{ background: "rgba(255,250,248,0.92)" }}>
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <img src="/logo.png" alt="WishMe Invites" className="h-14 w-auto object-contain" />
          </Link>
          <div className="flex items-center gap-6">
            <Link href="/" className="text-sm font-medium text-gray-500 hover:text-pink-500 transition-colors">
              ← Home
            </Link>
            <Link
              href="/templates"
              className="text-sm font-semibold px-5 py-2 rounded-full text-white transition-all hover:opacity-90 hover:scale-105"
              style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}
            >
              Templates
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section
        className="relative overflow-hidden pt-24 pb-20 px-4"
        style={{
          background:
            "radial-gradient(circle at top left,#fff,#fdfaf9 60%,#faebef 100%)",
        }}
      >
        {/* Decorative blobs */}
        <div className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-20 blur-3xl pointer-events-none"
          style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }} />
        <div className="absolute bottom-0 left-10 w-72 h-72 rounded-full opacity-10 blur-3xl pointer-events-none"
          style={{ background: "#ec4899" }} />

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold mb-6 border border-pink-200"
            style={{ background: "rgba(236,72,153,0.08)", color: "#ec4899" }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Digital Invitations · Eco-Friendly · Instant
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl md:text-6xl font-bold leading-tight mb-6"
            style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}
          >
            Send Beautiful Digital
            <span
              className="block bg-clip-text text-transparent"
              style={{ backgroundImage: "linear-gradient(135deg,#ec4899,#f97316)" }}
            >
              Invitations Instantly
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg md:text-xl text-gray-500 mb-10 max-w-2xl mx-auto leading-relaxed"
          >
            Eco-friendly, instant, fully customizable ”” the smarter way to invite
            your guests
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Link
              href="/templates"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full text-white font-semibold text-base shadow-lg hover:shadow-pink-200 hover:scale-105 transition-all"
              style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}
            >
              Explore E-invite Templates <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full font-semibold text-base border-2 hover:border-pink-400 hover:text-pink-500 transition-all"
              style={{ borderColor: "#ec4899", color: "#ec4899" }}
            >
              See How It Works
            </a>
          </motion.div>

          {/* Stats row */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.45 }}
            className="mt-16 grid grid-cols-3 gap-6 max-w-md mx-auto"
          >
            {[
              { value: "50K+", label: "Invites Sent" },
              { value: "100+", label: "Templates" },
              { value: "4.9★", label: "Rating" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div
                  className="text-2xl font-bold bg-clip-text text-transparent"
                  style={{ backgroundImage: "linear-gradient(135deg,#ec4899,#f97316)" }}
                >
                  {stat.value}
                </div>
                <div className="text-xs text-gray-400 mt-1">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* FEATURES GRID */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2
              className="text-3xl md:text-4xl font-bold mb-3"
              style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}
            >
              Everything You Need
            </h2>
            <p className="text-gray-400 text-base">Packed with powerful features to make sharing joyful</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {features.map((feat, i) => {
              const Icon = feat.icon;
              return (
                <motion.div
                  key={feat.title}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.45, delay: i * 0.07 }}
                  className="group relative p-6 rounded-2xl border border-pink-100 bg-white hover:border-pink-300 hover:shadow-lg hover:shadow-pink-50 transition-all duration-300 cursor-default"
                >
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform"
                    style={{ background: "linear-gradient(135deg,rgba(236,72,153,0.12),rgba(249,115,22,0.10))" }}
                  >
                    <Icon className="w-5 h-5" style={{ color: "#ec4899" }} />
                  </div>
                  <h3 className="font-semibold text-sm mb-1.5" style={{ color: "#2b2b2b" }}>
                    {feat.title}
                  </h3>
                  <p className="text-xs text-gray-400 leading-relaxed">{feat.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="py-16 px-4 overflow-hidden" style={{ background: "#fdf2f8" }}>
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <h2
              className="text-3xl md:text-4xl font-bold mb-2"
              style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}
            >
              Invites for Every Occasion
            </h2>
            <p className="text-gray-400 text-sm">Pick your occasion and start creating instantly</p>
          </div>

          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x snap-mandatory">
            {categories.map((cat, i) => (
              <motion.div
                key={cat.label}
                initial={{ opacity: 0, x: 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className="snap-start flex-shrink-0"
              >
                <Link
                  href="/templates"
                  className="group flex flex-col items-center justify-between gap-3 w-44 p-6 rounded-2xl text-white shadow-md hover:shadow-xl hover:scale-105 transition-all duration-300"
                  style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}
                >
                  <span className="text-3xl">{cat.emoji}</span>
                  <span className="font-semibold text-sm text-center leading-tight">{cat.label}</span>
                  <span className="text-xs opacity-80 group-hover:opacity-100 transition-opacity">
                    Create Now →
                  </span>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="py-24 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2
              className="text-3xl md:text-4xl font-bold mb-3"
              style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}
            >
              How It Works
            </h2>
            <p className="text-gray-400">Three simple steps to your perfect invitation</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {/* Connector line */}
            <div className="hidden md:block absolute top-10 left-1/6 right-1/6 h-0.5 opacity-20"
              style={{ background: "linear-gradient(90deg,#ec4899,#f97316)" }} />

            {steps.map((s, i) => (
              <motion.div
                key={s.step}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.15 }}
                className="relative flex flex-col items-center text-center p-8 rounded-2xl border border-pink-100 bg-white hover:shadow-lg hover:shadow-pink-50 transition-all"
              >
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl mb-5 shadow-sm"
                  style={{ background: "linear-gradient(135deg,rgba(236,72,153,0.12),rgba(249,115,22,0.10))" }}
                >
                  {s.icon}
                </div>
                <div
                  className="absolute -top-3 -right-3 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow"
                  style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}
                >
                  {s.step}
                </div>
                <h3
                  className="text-lg font-bold mb-2"
                  style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}
                >
                  {s.title}
                </h3>
                <p className="text-sm text-gray-400 leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA BANNER */}
      <section
        className="py-20 px-4 mx-4 md:mx-8 rounded-3xl mb-16"
        style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto text-center text-white"
        >
          <h2
            className="text-3xl md:text-5xl font-bold mb-4"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            Ready to create your invitation?
          </h2>
          <p className="text-white/80 text-lg mb-10">
            Join thousands of happy couples who chose the smarter way to invite
          </p>
          <Link
            href="/templates"
            className="inline-flex items-center gap-2 px-10 py-4 rounded-full bg-white font-semibold text-base hover:scale-105 transition-all shadow-xl"
            style={{ color: "#ec4899" }}
          >
            Browse Templates <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-pink-100 py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-gray-400">© 2026 WishMe Invites. All rights reserved.</p>
          <div className="flex items-center gap-6">
            {[
              { label: "Home", href: "/" },
              { label: "Templates", href: "/templates" },
              { label: "Blog", href: "/blog" },
            ].map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="text-sm text-gray-400 hover:text-pink-500 transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}


