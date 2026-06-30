"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown, Search, ShoppingBag, Menu, X, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { SiteConfig } from "@/lib/types";

const NAV_INVITATIONS = [
  "Wedding Invitations",
  "Engagement Invitations",
  "Reception Invitations",
  "Save the Date Cards",
  "Anniversary Cards",
  "Bridal Shower",
];

export default function SiteHeader({ config }: { config: SiteConfig }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [invDropOpen, setInvDropOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-zinc-100 shadow-[0_2px_15px_rgba(0,0,0,0.06)] transition-shadow duration-200">
      <div className="max-w-7xl mx-auto px-5 md:px-10 flex items-center justify-between h-16 md:h-[70px]">
        {/* Logo */}
        <Link href="/" className="flex-shrink-0">
          <img src="/logo.png" alt="Wish Me Invites" className="h-20 md:h-24 w-auto object-contain" />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {/* Invitations dropdown */}
          <div className="relative group">
            <button className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-[#2b2b2b] hover:text-[#ec4899] transition-colors rounded-lg hover:bg-pink-50">
              Invitations <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <div className="absolute top-full left-0 mt-1 w-52 bg-white rounded-2xl shadow-xl border border-zinc-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 py-2">
              {NAV_INVITATIONS.map(item => (
                <Link key={item} href="/templates"
                  className="block px-4 py-2 text-sm text-[#2b2b2b] hover:bg-pink-50 hover:text-[#ec4899] transition-colors">
                  {item}
                </Link>
              ))}
            </div>
          </div>

          {/* Dynamic CMS Header Menu */}
          <Link href="/" className="px-3 py-2 text-sm font-medium text-[#2b2b2b] hover:text-[#ec4899] transition-colors rounded-lg hover:bg-pink-50">
            Home
          </Link>
          {config?.headerMenu && config.headerMenu
            .filter(item => item.enabled && item.label && item.label.trim().length > 0)
            .sort((a, b) => a.order - b.order)
            .map(item => (
              <Link key={item.id} href={item.url} target={item.openInNewTab ? "_blank" : undefined} rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                className="px-3 py-2 text-sm font-medium text-[#2b2b2b] hover:text-[#ec4899] transition-colors rounded-lg hover:bg-pink-50">
                {item.label}
              </Link>
            ))}
        </nav>

        {/* Right icons */}
        <div className="flex items-center gap-3">
          <Link href="/templates" className="hidden sm:flex p-2 text-[#2b2b2b] hover:text-[#ec4899] transition-colors">
            <Search className="w-5 h-5" />
          </Link>
          <Link href="/templates" className="hidden sm:flex p-2 text-[#2b2b2b] hover:text-[#ec4899] transition-colors relative">
            <ShoppingBag className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 bg-[#ec4899] text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center">0</span>
          </Link>
          <div className="flex items-center gap-2 ml-2">
            <Link href="/templates" className="px-3 py-1.5 md:px-4 md:py-2 text-xs md:text-sm font-bold text-white bg-[#ec4899] hover:bg-[#d93a86] rounded-xl shadow-[0_4px_12px_rgba(236,72,153,0.3)] transition-all flex items-center gap-1.5 hover:-translate-y-0.5 whitespace-nowrap">
              Get Started <ArrowRight className="w-3 h-3 md:w-4 md:h-4" />
            </Link>
          </div>

          {/* Mobile hamburger */}
          <button onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="lg:hidden p-2 text-[#2b2b2b] hover:text-[#ec4899] hover:bg-pink-50 rounded-xl transition-colors">
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      <AnimatePresence>
        {mobileNavOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}
            className="lg:hidden overflow-hidden bg-white border-t border-zinc-100">
            <div className="px-5 py-4 flex flex-col gap-1 max-h-[70vh] overflow-y-auto">
              {/* Mobile Invitations dropdown */}
              <button onClick={() => setInvDropOpen(!invDropOpen)}
                className="flex items-center justify-between w-full py-3 px-3 text-sm font-semibold text-[#2b2b2b] hover:text-[#ec4899] hover:bg-pink-50 rounded-xl">
                Invitations <ChevronDown className={`w-4 h-4 transition-transform ${invDropOpen ? "rotate-180" : ""}`} />
              </button>
              <AnimatePresence>
                {invDropOpen && (
                  <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden pl-4">
                    {NAV_INVITATIONS.slice(0, 5).map(item => (
                      <Link key={item} href="/templates" onClick={() => setMobileNavOpen(false)}
                        className="block py-2 px-3 text-sm text-[#2b2b2b] hover:text-[#ec4899]">
                        {item}
                      </Link>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Dynamic CMS Header Menu (Mobile) */}
              <Link href="/" onClick={() => setMobileNavOpen(false)} className="block px-4 py-3 text-lg font-bold text-[#2b2b2b] border-b border-zinc-50 hover:bg-pink-50 hover:text-[#ec4899] transition-colors">
                Home
              </Link>
              {config?.headerMenu && config.headerMenu
                .filter(item => item.enabled && item.label && item.label.trim().length > 0)
                .sort((a, b) => a.order - b.order)
                .map(item => (
                  <Link key={item.id} href={item.url} target={item.openInNewTab ? "_blank" : undefined} rel={item.openInNewTab ? "noopener noreferrer" : undefined} onClick={() => setMobileNavOpen(false)}
                    className="flex items-center gap-2 py-3 px-3 text-sm font-semibold text-[#2b2b2b] hover:text-[#ec4899] hover:bg-pink-50 rounded-xl">
                    <span className="w-1.5 h-1.5 bg-[#ec4899] rounded-full" /> {item.label}
                  </Link>
                ))}

              <Link href="/templates" onClick={() => setMobileNavOpen(false)}
                className="mt-3 w-full py-3 text-center text-white font-bold rounded-xl"
                style={{ background: "linear-gradient(135deg,#ec4899,#f97316)" }}>
                Browse All Templates
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
