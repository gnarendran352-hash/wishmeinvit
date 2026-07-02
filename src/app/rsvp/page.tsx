"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import type { Variants } from "framer-motion";
import {
  Share2,
  Smartphone,
  BarChart2,
  CheckCircle,
  RefreshCw,
  MonitorSmartphone,
  Globe,
  Mail,
  FileDown,
  Copy,
  ChevronRight,
  ArrowRight,
} from "lucide-react";
import Image from "next/image";

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 32 },
  visible: { opacity: 1, y: 0 },
};

const rsvpFeatures = [
  {
    icon: <CheckCircle className="w-5 h-5 text-pink-500" />,
    title: "Online Confirmation",
    desc: "Guests tap once to confirm — no forms, no friction, no phone calls.",
  },
  {
    icon: <RefreshCw className="w-5 h-5 text-pink-500" />,
    title: "Real-time Updates",
    desc: "Watch responses roll in live from your dashboard as guests confirm.",
  },
  {
    icon: <MonitorSmartphone className="w-5 h-5 text-pink-500" />,
    title: "Works on Any Device",
    desc: "Fully responsive, mobile-first design that works perfectly on any screen.",
  },
  {
    icon: <Globe className="w-5 h-5 text-pink-500" />,
    title: "No App Required",
    desc: "Opens directly in the browser — no downloads, no accounts for guests.",
  },
  {
    icon: <Mail className="w-5 h-5 text-pink-500" />,
    title: "Share Anywhere",
    desc: "Share via WhatsApp, email, or copy the link — your choice, any channel.",
  },
  {
    icon: <FileDown className="w-5 h-5 text-pink-500" />,
    title: "Export Guest List",
    desc: "Download your confirmed guest list as CSV for venue & catering planning.",
  },
];

const flowSteps = [
  {
    icon: <Share2 className="w-7 h-7 text-pink-500" />,
    step: "01",
    title: "Create & Share",
    desc: "You share your invitation link via WhatsApp, email, or social media.",
  },
  {
    icon: <Smartphone className="w-7 h-7 text-pink-500" />,
    step: "02",
    title: "Guest Views",
    desc: "Your guest opens the link on their phone — beautiful, fast, no app needed.",
  },
  {
    icon: <BarChart2 className="w-7 h-7 text-pink-500" />,
    step: "03",
    title: "Track Responses",
    desc: "You see attendance confirmations in real-time from your dashboard.",
  },
];

export default function RSVPPage() {
  return (
    <div className="min-h-screen bg-[#fffaf8] text-[#2b2b2b]">
      {/* Navbar */}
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

      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-pink-50 via-[#fffaf8] to-orange-50 py-24 px-4">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-pink-200 rounded-full opacity-20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-orange-200 rounded-full opacity-20 blur-3xl pointer-events-none" />

        <div className="relative max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 bg-white border border-pink-200 text-pink-600 text-sm font-semibold px-4 py-1.5 rounded-full shadow-sm mb-6"
          >
            <CheckCircle className="w-4 h-4" />
            Built into every invitation
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl md:text-6xl font-bold leading-tight mb-6"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            Smart RSVP &mdash;{" "}
            <span className="bg-gradient-to-r from-pink-500 to-orange-400 bg-clip-text text-transparent">
              Know Who&apos;s Coming
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg md:text-xl text-gray-500 max-w-2xl mx-auto mb-10"
          >
            Every invitation comes with a public link. Your guests confirm
            attendance instantly online &mdash; no app, no hassle.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-wrap gap-4 justify-center"
          >
            <Link
              href="/templates"
              className="bg-gradient-to-r from-pink-500 to-orange-400 text-white px-8 py-3.5 rounded-full font-semibold text-base shadow-lg hover:opacity-90 hover:shadow-pink-300 transition-all duration-200 flex items-center gap-2"
            >
              Create Your Invitation <ChevronRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* HOW RSVP WORKS */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            className="text-center mb-14"
          >
            <span className="text-pink-500 font-semibold text-sm uppercase tracking-widest">
              Simple Flow
            </span>
            <h2
              className="text-3xl md:text-4xl font-bold mt-2"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              How RSVP Works
            </h2>
          </motion.div>

          <div className="flex flex-col md:flex-row items-center gap-0">
            {flowSteps.map((s, i) => (
              <div key={s.step} className="flex flex-col md:flex-row items-center flex-1">
                <motion.div
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  variants={fadeUp}
                  className="relative bg-[#fffaf8] border border-pink-100 rounded-2xl p-7 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 text-center w-full"
                >
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 bg-gradient-to-br from-pink-500 to-orange-400 text-white text-xs font-bold rounded-full flex items-center justify-center shadow">
                    {s.step}
                  </div>
                  <div className="w-14 h-14 bg-pink-50 rounded-2xl flex items-center justify-center mx-auto mb-4 mt-3">
                    {s.icon}
                  </div>
                  <h3
                    className="font-bold text-lg mb-2"
                    style={{ fontFamily: "var(--font-heading)" }}
                  >
                    {s.title}
                  </h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{s.desc}</p>
                </motion.div>
                {i < flowSteps.length - 1 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    className="hidden md:flex items-center justify-center mx-2 shrink-0"
                  >
                    <ArrowRight className="w-8 h-8 text-pink-300" />
                  </motion.div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES GRID */}
      <section className="py-20 px-4 bg-gradient-to-br from-pink-50 to-orange-50">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            className="text-center mb-12"
          >
            <span className="text-pink-500 font-semibold text-sm uppercase tracking-widest">
              Features
            </span>
            <h2
              className="text-3xl md:text-4xl font-bold mt-2"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              Everything Built In
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            {rsvpFeatures.map((f, i) => (
              <motion.div
                key={f.title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                className="bg-white rounded-2xl p-5 border border-pink-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 flex gap-3"
              >
                <div className="w-10 h-10 shrink-0 bg-pink-50 rounded-xl flex items-center justify-center mt-0.5">
                  {f.icon}
                </div>
                <div>
                  <h3 className="font-bold text-sm mb-1">{f.title}</h3>
                  <p className="text-gray-500 text-xs leading-relaxed">{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* DEMO RSVP CARD */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            className="text-center mb-12"
          >
            <span className="text-pink-500 font-semibold text-sm uppercase tracking-widest">
              Live Demo
            </span>
            <h2
              className="text-3xl md:text-4xl font-bold mt-2"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              What Your Guests See
            </h2>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            className="flex justify-center"
          >
            <div className="w-full max-w-sm bg-gradient-to-b from-pink-50 to-[#fffaf8] border border-pink-200 rounded-3xl shadow-2xl overflow-hidden">
              {/* Card header */}
              <div className="bg-gradient-to-r from-pink-500 to-orange-400 py-10 px-6 text-center text-white">
                <p className="text-pink-100 text-xs uppercase tracking-widest mb-1 font-semibold">
                  You&apos;re Invited
                </p>
                <h3
                  className="text-3xl font-bold mb-1"
                  style={{ fontFamily: "var(--font-heading)" }}
                >
                  Sarah &amp; James
                </h3>
                <p className="text-pink-100 text-sm">December 25, 2025</p>
                <p className="text-pink-100 text-xs mt-1">
                  Grand Ballroom, Chennai
                </p>
              </div>
              {/* RSVP section */}
              <div className="px-6 py-8 text-center">
                <p className="text-gray-500 text-sm mb-6">
                  Will you be joining us on our special day?
                </p>
                <div className="flex flex-col gap-3">
                  <button className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-3.5 rounded-xl font-bold text-base flex items-center justify-center gap-2 shadow transition-all">
                    ✓&nbsp;Yes, I&apos;ll be there!
                  </button>
                  <button className="w-full bg-rose-500 hover:bg-rose-600 text-white py-3.5 rounded-xl font-bold text-base flex items-center justify-center gap-2 shadow transition-all">
                    ✗&nbsp;Sorry, can&apos;t make it
                  </button>
                </div>
                <p className="text-gray-400 text-xs mt-5">
                  Powered by{" "}
                  <span className="text-pink-500 font-semibold">
                    WishMe Invites
                  </span>
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* INVITATION LINK */}
      <section className="py-16 px-4 bg-[#fffaf8]">
        <div className="max-w-xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            className="text-center mb-8"
          >
            <span className="text-pink-500 font-semibold text-sm uppercase tracking-widest">
              Your Link
            </span>
            <h2
              className="text-2xl md:text-3xl font-bold mt-2"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              Share Your Invitation Instantly
            </h2>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            className="flex items-center bg-white border border-pink-200 rounded-full px-5 py-3.5 shadow-md gap-3"
          >
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse shrink-0" />
            <span className="flex-1 text-sm text-gray-600 font-mono truncate">
               wish-me-invites.web.app/card/
              <span className="text-pink-500 font-semibold">[your-id]</span>
            </span>
            <button className="shrink-0 bg-pink-50 hover:bg-pink-100 border border-pink-200 text-pink-500 p-2 rounded-full transition-colors">
              <Copy className="w-4 h-4" />
            </button>
          </motion.div>
          <p className="text-center text-xs text-gray-400 mt-3">
            Your unique link is generated instantly when you create an
            invitation.
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={fadeUp}
          className="max-w-3xl mx-auto bg-gradient-to-r from-pink-500 to-orange-400 rounded-3xl p-10 text-center text-white shadow-2xl"
        >
          <h2
            className="text-3xl md:text-4xl font-bold mb-4"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            Start Tracking RSVPs Today
          </h2>
          <p className="text-pink-100 mb-8 text-lg">
            Create your invitation now and know exactly who&apos;s coming to
            your wedding.
          </p>
          <Link
            href="/templates"
            className="inline-flex items-center gap-2 bg-white text-pink-500 px-8 py-3.5 rounded-full font-bold text-base shadow hover:shadow-lg hover:scale-105 transition-all duration-200"
          >
            Create Your Invitation <ChevronRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </section>

      {/* FOOTER */}
      <footer className="bg-white border-t border-pink-100 py-8 px-4 text-center text-sm text-gray-400">
        <p>&copy; {new Date().getFullYear()} WishMe Invites. All rights reserved.</p>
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
          <Link href="/blog" className="hover:text-pink-500 transition-colors">
            Blog
          </Link>
        </div>
      </footer>
    </div>
  );
}
