"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  MessageCircle,
  Download,
  Upload,
  Send,
  CheckCircle,
  Zap,
  Users,
  BarChart2,
  Copy,
  ChevronRight,
} from "lucide-react";
import Image from "next/image";

import type { Variants } from "framer-motion";

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 32 },
  visible: { opacity: 1, y: 0 },
};

const steps = [
  {
    icon: <MessageCircle className="w-7 h-7 text-pink-500" />,
    title: "Create Invitation",
    desc: "Pick a template and customize with your details, photo & colors.",
    step: "01",
  },
  {
    icon: <Download className="w-7 h-7 text-pink-500" />,
    title: "Download HD Image",
    desc: "Export your invitation as a high-resolution PNG instantly.",
    step: "02",
  },
  {
    icon: <Upload className="w-7 h-7 text-pink-500" />,
    title: "Upload Guest CSV",
    desc: "Import your guest list with names, phones & personal greetings.",
    step: "03",
  },
  {
    icon: <Send className="w-7 h-7 text-pink-500" />,
    title: "Send to All",
    desc: "One-click bulk WhatsApp messaging to your entire guest list.",
    step: "04",
  },
];

const features = [
  {
    icon: <CheckCircle className="w-6 h-6 text-pink-500" />,
    title: "Personalized Messages",
    desc: "Each guest receives a message with their own name, making every invite feel special and personal.",
  },
  {
    icon: <Zap className="w-6 h-6 text-pink-500" />,
    title: "Instant Delivery",
    desc: "Messages are sent immediately via WhatsApp ”” no delays, no email spam folders.",
  },
  {
    icon: <BarChart2 className="w-6 h-6 text-pink-500" />,
    title: "Track Opens",
    desc: "See who viewed your invitation link in real-time from your dashboard.",
  },
  {
    icon: <Users className="w-6 h-6 text-pink-500" />,
    title: "Bulk Send 500+",
    desc: "Send to hundreds of guests in minutes ”” perfect for large family weddings.",
  },
];

export default function WhatsAppInvitesPage() {
  return (
    <div className="min-h-screen bg-[#fffaf8] text-[#2b2b2b]">
      {/* â”€â”€ Navbar â”€â”€ */}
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
          <nav className="flex items-center gap-6 text-sm font-medium text-[#2b2b2b]">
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

      {/* â”€â”€ HERO â”€â”€ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-pink-50 via-[#fffaf8] to-orange-50 py-24 px-4">
        {/* decorative blobs */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-pink-200 rounded-full opacity-20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-orange-200 rounded-full opacity-20 blur-3xl pointer-events-none" />

        <div className="relative max-w-4xl mx-auto text-center">
          {/* WhatsApp badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 bg-white border border-green-200 text-green-700 text-sm font-semibold px-4 py-1.5 rounded-full shadow-sm mb-6"
          >
            <MessageCircle className="w-4 h-4 text-[#25D366]" />
            WhatsApp Bulk Sending ”” Now Live
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl md:text-6xl font-bold leading-tight mb-6"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            Send Wedding Invites to{" "}
            <span className="bg-gradient-to-r from-pink-500 to-orange-400 bg-clip-text text-transparent">
              1000s via WhatsApp
            </span>
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="flex items-center justify-center gap-2 mb-4"
          >
            <MessageCircle className="w-6 h-6 text-[#25D366]" />
            <span className="inline-block bg-green-100 text-green-700 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-widest">
              Powered by WhatsApp
            </span>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="text-lg md:text-xl text-gray-500 max-w-2xl mx-auto mb-10"
          >
            Create once, bulk-send to your entire guest list in minutes using
            our CSV upload feature ”” with personalized names for every guest.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.35 }}
            className="flex flex-wrap gap-4 justify-center"
          >
            <Link
              href="/templates"
              className="bg-gradient-to-r from-pink-500 to-orange-400 text-white px-8 py-3.5 rounded-full font-semibold text-base shadow-lg hover:opacity-90 hover:shadow-pink-300 transition-all duration-200 flex items-center gap-2"
            >
              Start Sending Now <ChevronRight className="w-4 h-4" />
            </Link>
            <button className="border-2 border-pink-400 text-pink-500 px-8 py-3.5 rounded-full font-semibold text-base hover:bg-pink-50 transition-all duration-200">
              Watch How It Works
            </button>
          </motion.div>
        </div>
      </section>

      {/* â”€â”€ HOW IT WORKS â”€â”€ */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            className="text-center mb-14"
          >
            <span className="text-pink-500 font-semibold text-sm uppercase tracking-widest">
              Simple Process
            </span>
            <h2
              className="text-3xl md:text-4xl font-bold mt-2"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              How It Works
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((s, i) => (
              <motion.div
                key={s.step}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                className="relative bg-[#fffaf8] border border-pink-100 rounded-2xl p-6 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300"
              >
                <div className="absolute -top-3 -left-3 w-8 h-8 bg-gradient-to-br from-pink-500 to-orange-400 text-white text-xs font-bold rounded-full flex items-center justify-center shadow">
                  {s.step}
                </div>
                <div className="w-12 h-12 bg-pink-50 rounded-xl flex items-center justify-center mb-4">
                  {s.icon}
                </div>
                <h3 className="font-bold text-base mb-1">{s.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* â”€â”€ FEATURES â”€â”€ */}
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
              Why WishMe
            </span>
            <h2
              className="text-3xl md:text-4xl font-bold mt-2"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              Everything You Need
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                className="bg-white rounded-2xl p-6 border border-pink-100 shadow-sm hover:shadow-md transition-all duration-300 flex gap-4"
              >
                <div className="w-11 h-11 shrink-0 bg-pink-50 rounded-xl flex items-center justify-center">
                  {f.icon}
                </div>
                <div>
                  <h3 className="font-bold text-base mb-1">{f.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* â”€â”€ WHATSAPP MESSAGE PREVIEW â”€â”€ */}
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
              Preview
            </span>
            <h2
              className="text-3xl md:text-4xl font-bold mt-2"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              What Your Guests Receive
            </h2>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            className="flex justify-center"
          >
            {/* Phone mockup */}
            <div className="bg-[#e5ddd5] rounded-3xl p-6 w-full max-w-sm shadow-2xl">
              {/* WhatsApp top bar */}
              <div className="flex items-center gap-3 mb-4 pb-3 border-b border-[#c9bbae]">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-pink-400 to-orange-400 flex items-center justify-center text-white font-bold text-sm">
                  W
                </div>
                <div>
                  <p className="font-bold text-sm text-[#2b2b2b]">
                    WishMe Invites
                  </p>
                  <p className="text-xs text-gray-500">Online</p>
                </div>
              </div>
              {/* Bubble */}
              <div className="flex justify-end">
                <div className="bg-[#dcf8c6] rounded-2xl rounded-tr-sm px-4 py-3 max-w-[85%] shadow-sm">
                  <p className="text-sm text-[#2b2b2b] leading-relaxed">
                    💌 <strong>You are invited!</strong>
                    <br />
                    <br />
                    🌸 <strong>Sarah &amp; James</strong>
                    <br />
                    📅 Dec 25, 2025
                    <br />
                    📍 Grand Ballroom, Chennai
                    <br />
                    <br />
                    👇 View your invitation:
                    <br />
                    <a
                      href="#"
                      className="text-blue-600 underline break-all text-xs"
                    >
                      wedding-i.web.app/card/demo
                    </a>
                  </p>
                  <p className="text-right text-[10px] text-gray-400 mt-1">
                    10:32 AM ✓✓
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* â”€â”€ CSV FORMAT â”€â”€ */}
      <section className="py-20 px-4 bg-[#fffaf8]">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            className="text-center mb-10"
          >
            <span className="text-pink-500 font-semibold text-sm uppercase tracking-widest">
              CSV Upload
            </span>
            <h2
              className="text-3xl md:text-4xl font-bold mt-2"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              Simple CSV Format
            </h2>
            <p className="text-gray-500 mt-3 text-base">
              Prepare your guest list in seconds using any spreadsheet app.
            </p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
          >
            <div className="relative bg-gray-900 rounded-2xl overflow-hidden shadow-xl">
              <div className="flex items-center gap-1.5 px-4 py-3 bg-gray-800 border-b border-gray-700">
                <span className="w-3 h-3 rounded-full bg-red-500" />
                <span className="w-3 h-3 rounded-full bg-yellow-400" />
                <span className="w-3 h-3 rounded-full bg-green-500" />
                <span className="ml-4 text-xs text-gray-400 font-mono">
                  guest_list.csv
                </span>
              </div>
              <pre className="p-5 text-sm font-mono text-green-300 overflow-x-auto leading-relaxed">
                <span className="text-pink-400">Name</span>
                {","}
                <span className="text-pink-400">Phone</span>
                {","}
                <span className="text-pink-400">Greeting</span>
                {"\n"}
                <span className="text-gray-300">Priya Sharma</span>
                {","}
                <span className="text-blue-300">+919876543210</span>
                {","}
                <span className="text-yellow-300">
                  Dear Priya, we'd love to see you!
                </span>
                {"\n"}
                <span className="text-gray-300">Rahul Verma</span>
                {","}
                <span className="text-blue-300">+919123456789</span>
                {","}
                <span className="text-yellow-300">
                  Dear Rahul, your presence means the world!
                </span>
                {"\n"}
                <span className="text-gray-300">Meena Nair</span>
                {","}
                <span className="text-blue-300">+919988776655</span>
                {","}
                <span className="text-yellow-300">
                  Meena, join us for our special day!
                </span>
              </pre>
            </div>
            <p className="text-center text-xs text-gray-400 mt-3">
              3 columns required: <strong>Name</strong>,{" "}
              <strong>Phone</strong>, <strong>Greeting</strong>
            </p>
          </motion.div>
        </div>
      </section>

      {/* â”€â”€ CTA BANNER â”€â”€ */}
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
            Ready to Wow Your Guests?
          </h2>
          <p className="text-pink-100 mb-8 text-lg">
            Create your invitation in minutes and send it to your entire guest
            list instantly.
          </p>
          <Link
            href="/templates"
            className="inline-flex items-center gap-2 bg-white text-pink-500 px-8 py-3.5 rounded-full font-bold text-base shadow hover:shadow-lg hover:scale-105 transition-all duration-200"
          >
            Browse Templates <ChevronRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </section>

      {/* â”€â”€ FOOTER â”€â”€ */}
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
          <Link href="/rsvp" className="hover:text-pink-500 transition-colors">
            RSVP
          </Link>
          <Link href="/blog" className="hover:text-pink-500 transition-colors">
            Blog
          </Link>
        </div>
      </footer>
    </div>
  );
}


