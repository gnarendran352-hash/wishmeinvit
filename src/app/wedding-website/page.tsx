"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Globe,
  CheckSquare,
  Image as ImageIcon,
  ArrowRight,
  Sparkles,
  Star,
  Check,
} from "lucide-react";

const features = [
  {
    icon: Globe,
    title: "Custom Wedding URL",
    subtitle: "yourname.wishmeinvites.com",
    desc: "Your very own web address ”” share it anywhere and let guests find everything in one place. No app downloads, no confusion.",
    imageSide: "right",
    gradient: "from-pink-100 to-orange-50",
  },
  {
    icon: CheckSquare,
    title: "Built-in RSVP System",
    subtitle: "Guests confirm attendance online",
    desc: "Collect RSVPs effortlessly. Real-time dashboard shows you exactly who's coming, dietary preferences and guest count ”” all without a single phone call.",
    imageSide: "left",
    gradient: "from-orange-50 to-rose-100",
  },
  {
    icon: ImageIcon,
    title: "Beautiful Photo Gallery",
    subtitle: "Share memories with guests",
    desc: "Upload unlimited engagement and pre-wedding photos. Your guests can relive every moment before the big day through a curated, stunning gallery.",
    imageSide: "right",
    gradient: "from-pink-50 to-fuchsia-100",
  },
];

const pricingPlans = [
  {
    name: "Free",
    price: "₹0",
    period: "forever",
    color: "default",
    features: [
      "1 Wedding Website",
      "Custom URL (wishme.app/name)",
      "Basic Template",
      "RSVP up to 50 guests",
      "5 Photos",
      "WishMe Branding",
    ],
    cta: "Get Started Free",
    href: "/templates",
  },
  {
    name: "Starter",
    price: "₹999",
    period: "one-time",
    color: "default",
    features: [
      "1 Wedding Website",
      "yourname.wishmeinvites.com",
      "10 Premium Templates",
      "RSVP up to 200 guests",
      "50 Photos",
      "Remove WishMe Branding",
      "WhatsApp Sharing",
    ],
    cta: "Choose Starter",
    href: "/templates",
    popular: false,
  },
  {
    name: "Premium",
    price: "₹2499",
    period: "one-time",
    color: "pink",
    features: [
      "Unlimited Wedding Websites",
      "yourname.wishmeinvites.com",
      "All 100+ Templates",
      "Unlimited RSVP Guests",
      "Unlimited Photos",
      "Remove WishMe Branding",
      "WhatsApp Bulk Send (CSV)",
      "QR Code Generator",
      "Priority Support",
      "1 Year Hosting Included",
    ],
    cta: "Go Premium",
    href: "/templates",
    popular: true,
  },
];

export default function WeddingWebsitePage() {
  return (
    <div className="min-h-screen" style={{ background: "#fffaf8", color: "#2b2b2b" }}>
      {/* Sticky Navbar */}
      <nav
        className="sticky top-0 z-50 backdrop-blur-md border-b border-pink-100"
        style={{ background: "rgba(255,250,248,0.92)" }}
      >
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <img src="/logo.png" alt="WishMe Invites" className="h-14 w-auto object-contain" />
          </Link>
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="text-sm font-medium text-gray-500 hover:text-pink-500 transition-colors"
            >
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
      <section className="relative overflow-hidden pt-20 pb-16 px-4">
        {/* Bg blobs */}
        <div
          className="absolute -top-20 -right-20 w-[500px] h-[500px] rounded-full opacity-15 blur-3xl pointer-events-none"
          style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}
        />
        <div
          className="absolute bottom-0 -left-20 w-80 h-80 rounded-full opacity-10 blur-3xl pointer-events-none"
          style={{ background: "#f97316" }}
        />

        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center relative z-10">
          {/* Left content */}
          <div>
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold mb-6 border border-pink-200"
              style={{ background: "rgba(236,72,153,0.08)", color: "#ec4899" }}
            >
              <Globe className="w-3.5 h-3.5" />
              🌐 Digital Wedding Experience
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl md:text-6xl font-bold leading-tight mb-6"
              style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}
            >
              Your Wedding,{" "}
              <span
                className="bg-clip-text text-transparent"
                style={{ backgroundImage: "linear-gradient(135deg,#ec4899,#f97316)" }}
              >
                Your Website
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-lg text-gray-500 leading-relaxed mb-10"
            >
              Share your love story, photos, events and RSVP &mdash; all in one beautiful
              website only for you
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-4"
            >
              <Link
                href="/templates"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-full text-white font-semibold text-base shadow-lg hover:shadow-pink-200 hover:scale-105 transition-all"
                style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}
              >
                Create Your Wedding Website <ArrowRight className="w-4 h-4" />
              </Link>
            </motion.div>

            {/* Trust badges */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.5 }}
              className="flex items-center gap-5 mt-10"
            >
              {[
                { icon: "⚡", label: "Live in 2 mins" },
                { icon: "🔒", label: "100% Secure" },
                { icon: "📱", label: "Mobile Ready" },
              ].map((b) => (
                <div key={b.label} className="flex items-center gap-1.5 text-xs text-gray-400">
                  <span>{b.icon}</span>
                  <span>{b.label}</span>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right — Mockup card */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.25 }}
            className="relative"
          >
            {/* Browser chrome mockup */}
            <div className="rounded-2xl shadow-2xl overflow-hidden border border-pink-100">
              {/* Browser bar */}
              <div className="flex items-center gap-2 px-4 py-2.5 bg-gray-50 border-b border-gray-200">
                <div className="w-3 h-3 rounded-full bg-red-400" />
                <div className="w-3 h-3 rounded-full bg-yellow-400" />
                <div className="w-3 h-3 rounded-full bg-green-400" />
                <div
                  className="ml-3 flex-1 text-xs rounded-full px-3 py-1 text-gray-400 bg-white border border-gray-200"
                >
                  priya-arjun.wishmeinvites.com
                </div>
              </div>

              {/* Mini wedding website content */}
              <div
                className="p-0 relative"
                style={{
                  background: "linear-gradient(160deg,#fff5f7 0%,#fdf2e9 50%,#fff8f0 100%)",
                }}
              >
                {/* Hero area */}
                <div className="text-center py-10 px-6 relative overflow-hidden">
                  <div
                    className="absolute inset-0 opacity-30"
                    style={{
                      backgroundImage:
                        "radial-gradient(circle at 30% 50%,#ec489920 0%,transparent 60%), radial-gradient(circle at 70% 30%,#f9731620 0%,transparent 60%)",
                    }}
                  />
                  <div className="relative z-10">
                    <div className="inline-flex items-center gap-1 text-xs font-medium mb-3 px-3 py-1 rounded-full"
                      style={{ background: "rgba(236,72,153,0.10)", color: "#ec4899" }}>
                      <Star className="w-3 h-3 fill-current" /> We&apos;re Getting Married
                    </div>
                    <h2
                      className="text-2xl font-bold mb-1"
                      style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}
                    >
                      Priya &amp; Arjun
                    </h2>
                    <p className="text-xs text-gray-400 mb-4">December 15, 2026 · Grand Palace, Mumbai</p>

                    {/* Countdown boxes */}
                    <div className="flex justify-center gap-3 mb-5">
                      {[
                        { val: "174", unit: "Days" },
                        { val: "12", unit: "Hrs" },
                        { val: "34", unit: "Mins" },
                      ].map((c) => (
                        <div
                          key={c.unit}
                          className="flex flex-col items-center w-14 py-2 rounded-xl"
                          style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}
                        >
                          <span className="text-white font-bold text-lg leading-none">{c.val}</span>
                          <span className="text-white/70 text-[10px]">{c.unit}</span>
                        </div>
                      ))}
                    </div>

                    {/* RSVP button */}
                    <button
                      className="px-6 py-2 rounded-full text-white text-xs font-semibold shadow-md"
                      style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}
                    >
                      RSVP Now ✉️
                    </button>
                  </div>
                </div>

                {/* Mini gallery strip */}
                <div className="flex gap-1.5 px-3 pb-4">
                  {["#fce7f3", "#fed7aa", "#fdf2f8", "#fff7ed"].map((c, i) => (
                    <div
                      key={i}
                      className="flex-1 h-14 rounded-xl flex items-center justify-center text-lg"
                      style={{ background: c }}
                    >
                      {["📸", "🌸", "💌", "🎶"][i]}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Floating badge */}
            <div
              className="absolute -bottom-4 -left-4 px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-sm font-semibold text-white"
              style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}
            >
              <Sparkles className="w-4 h-4" /> Live in 2 minutes
            </div>
          </motion.div>
        </div>
      </section>

      {/* ALTERNATING FEATURES */}
      <section className="py-24 px-4">
        <div className="max-w-5xl mx-auto space-y-24">
          <div className="text-center mb-4">
            <h2
              className="text-3xl md:text-4xl font-bold mb-3"
              style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}
            >
              Everything in One Place
            </h2>
            <p className="text-gray-400">A complete digital wedding package for the modern couple</p>
          </div>

          {features.map((feat, i) => {
            const Icon = feat.icon;
            const isRight = feat.imageSide === "right";
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.6 }}
                className={`grid grid-cols-1 md:grid-cols-2 gap-12 items-center ${
                  isRight ? "" : "md:[&>*:first-child]:order-2"
                }`}
              >
                {/* Text */}
                <div>
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-5"
                    style={{
                      background:
                        "linear-gradient(135deg,rgba(236,72,153,0.12),rgba(249,115,22,0.10))",
                    }}
                  >
                    <Icon className="w-6 h-6" style={{ color: "#ec4899" }} />
                  </div>
                  <p
                    className="text-xs font-semibold tracking-widest uppercase mb-2"
                    style={{ color: "#ec4899" }}
                  >
                    {feat.subtitle}
                  </p>
                  <h3
                    className="text-2xl md:text-3xl font-bold mb-4"
                    style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}
                  >
                    {feat.title}
                  </h3>
                  <p className="text-gray-500 leading-relaxed text-base">{feat.desc}</p>
                  <Link
                    href="/templates"
                    className="inline-flex items-center gap-1.5 mt-6 text-sm font-semibold hover:gap-2.5 transition-all"
                    style={{ color: "#ec4899" }}
                  >
                    Get Started <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>

                {/* Image placeholder */}
                <div
                  className={`relative h-72 md:h-80 rounded-3xl overflow-hidden shadow-lg bg-gradient-to-br ${feat.gradient} flex items-center justify-center`}
                >
                  {/* Decorative content based on feature */}
                  {i === 0 && (
                    <div className="text-center">
                      <div className="text-5xl mb-3">🌐</div>
                      <div
                        className="px-6 py-3 rounded-2xl text-sm font-semibold shadow-md text-white"
                        style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}
                      >
                        priya-arjun.wishmeinvites.com
                      </div>
                      <p className="text-xs text-gray-400 mt-3">Your unique wedding URL</p>
                    </div>
                  )}
                  {i === 1 && (
                    <div className="w-56 space-y-3">
                      {["Rahul Kumar ✅", "Meera Sharma ✅", "Ankit Joshi ⏳", "Priti Nair ✅"].map(
                        (g) => (
                          <div
                            key={g}
                            className="flex items-center gap-3 bg-white/80 px-4 py-2.5 rounded-xl shadow-sm text-sm font-medium text-gray-700"
                          >
                            <span
                              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                              style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}
                            >
                              {g[0]}
                            </span>
                            {g}
                          </div>
                        )
                      )}
                    </div>
                  )}
                  {i === 2 && (
                    <div className="grid grid-cols-2 gap-3 p-4">
                      {["💍", "🌸", "📸", "✨"].map((em, idx) => (
                        <div
                          key={idx}
                          className="w-24 h-24 rounded-2xl flex items-center justify-center text-4xl shadow-md"
                          style={{
                            background: [
                              "rgba(236,72,153,0.15)",
                              "rgba(249,115,22,0.12)",
                              "rgba(244,114,182,0.18)",
                              "rgba(251,146,60,0.12)",
                            ][idx],
                          }}
                        >
                          {em}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* PRICING */}
      <section className="py-24 px-4" style={{ background: "#fdf2f8" }}>
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-14"
          >
            <h2
              className="text-3xl md:text-4xl font-bold mb-3"
              style={{ fontFamily: "var(--font-heading)", color: "#2b2b2b" }}
            >
              Simple, Honest Pricing
            </h2>
            <p className="text-gray-400">No hidden fees. One-time payment. Yours forever.</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            {pricingPlans.map((plan, i) => {
              const isPink = plan.color === "pink";
              return (
                <motion.div
                  key={plan.name}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className={`relative rounded-2xl border p-8 flex flex-col gap-6 ${
                    isPink ? "shadow-2xl shadow-pink-200 scale-105" : "bg-white shadow-sm"
                  }`}
                  style={
                    isPink
                      ? { background: "linear-gradient(135deg,#ec4899,#f97316)", borderColor: "transparent", color: "#fff" }
                      : { borderColor: "#fce7f3" }
                  }
                >
                  {plan.popular && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-bold bg-white shadow-md"
                      style={{ color: "#ec4899" }}>
                      ⭐ Most Popular
                    </div>
                  )}
                  <div>
                    <p className={`text-sm font-semibold mb-1 ${isPink ? "text-white/70" : "text-gray-400"}`}>
                      {plan.name}
                    </p>
                    <div className="flex items-end gap-1">
                      <span className={`text-4xl font-bold ${isPink ? "text-white" : ""}`}
                        style={!isPink ? { fontFamily: "var(--font-heading)" } : { fontFamily: "var(--font-heading)" }}>
                        {plan.price}
                      </span>
                      <span className={`text-sm mb-1.5 ${isPink ? "text-white/70" : "text-gray-400"}`}>
                        /{plan.period}
                      </span>
                    </div>
                  </div>

                  <ul className="space-y-2.5 flex-1">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5 text-sm">
                        <Check
                          className={`w-4 h-4 mt-0.5 flex-shrink-0 ${isPink ? "text-white" : ""}`}
                          style={!isPink ? { color: "#ec4899" } : {}}
                        />
                        <span className={isPink ? "text-white/90" : "text-gray-600"}>{f}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href={plan.href}
                    className={`w-full text-center py-3 rounded-xl font-semibold text-sm transition-all hover:scale-105 ${
                      isPink
                        ? "bg-white hover:bg-white/90"
                        : "text-white"
                    }`}
                    style={
                      isPink
                        ? { color: "#ec4899" }
                        : { background: "linear-gradient(135deg,#ec4899,#f97316)", color: "#fff" }
                    }
                  >
                    {plan.cta}
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA BANNER */}
      <section
        className="py-20 px-4 mx-4 md:mx-8 rounded-3xl my-16"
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
            Join thousands of happy couples who chose the smarter way to celebrate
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


