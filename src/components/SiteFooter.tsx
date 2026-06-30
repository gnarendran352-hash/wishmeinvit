import React from "react";
import Link from "next/link";
import type { SiteConfig } from "@/lib/types";

const FOOTER_LINKS = {
  "Invitations": [
    { label: "Wedding Invitations", url: "/templates?category=wedding" },
    { label: "Engagement Invitations", url: "/templates?category=engagement" },
    { label: "Reception Invitations", url: "/templates?category=reception" },
    { label: "Save The Date", url: "/templates?category=save-the-date" },
    { label: "All Categories", url: "/templates" },
  ],
  "Wedding Website": [
    { label: "Features", url: "/wedding-website" },
    { label: "Examples", url: "/wedding-website" },
    { label: "RSVP Management", url: "/rsvp" },
    { label: "Pricing", url: "/pricing" },
  ],
  "Support": [
    { label: "Help Center", url: "/help-center" },
    { label: "Contact Us", url: "/contact" },
    { label: "Terms & Conditions", url: "/terms-and-conditions" },
    { label: "Privacy Policy", url: "/privacy-policy" },
    { label: "Refund Policy", url: "/refund-policy" },
  ]
};

export default function SiteFooter({ config }: { config?: SiteConfig | null }) {
  return (
    <footer className="px-5 md:px-10 pt-14 pb-6" style={{ background: "#1a0a0c", color: "#ccc" }}>
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 mb-10">
          {/* Brand */}
          <div className="col-span-2 md:col-span-3 lg:col-span-2">
            <img src="/logo.png" alt="WishMe Invites" className="h-16 w-auto mb-4" />
            <p className="text-xs text-zinc-400 leading-relaxed mb-4 pr-4">
              Everything you need for your perfect celebration. Digital Invitations, Wedding Websites, RSVP and more.
            </p>
            <div className="flex gap-3">
              {(config?.socialLinks || []).filter(s => s.enabled).map(s => {
                let iconClass = s.icon ? s.icon.toLowerCase() : s.platform.toLowerCase();
                if (iconClass === "facebook") iconClass = "facebook-f";
                if (iconClass === "pinterest") iconClass = "pinterest-p";
                return (
                  <a key={s.platform} href={s.url} target="_blank" rel="noopener noreferrer" title={s.platform}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs transition-all hover:scale-110"
                    style={{ background: "#ec4899", color: "#fff" }}>
                    <i className={"fa-brands fa-" + iconClass} />
                  </a>
                );
              })}
            </div>
          </div>
          
          {/* Links */}
          <div className="min-w-[120px]">
            <h4 className="font-bold text-white text-sm mb-3" style={{ fontFamily: "var(--font-heading)" }}>Quick Links</h4>
            <ul className="space-y-2">
              {[
                { label: 'Home', url: '/' },
                { label: 'About Us', url: '/about-us' },
                { label: 'How It Works', url: '/how-it-works' },
                { label: 'Pricing', url: '/pricing' },
                { label: 'FAQ', url: '/faq' },
              ].map(item => (
                <li key={item.label}>
                  <Link href={item.url} className="text-xs text-zinc-400 hover:text-[#ec4899] transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          
          <div className="min-w-[120px]">
            <h4 className="font-bold text-white text-sm mb-3" style={{ fontFamily: "var(--font-heading)" }}>Invitations</h4>
            <ul className="space-y-2">
              {FOOTER_LINKS["Invitations"].map(link => (
                <li key={link.label}>
                  <Link href={link.url} className="text-xs text-zinc-400 hover:text-[#ec4899] transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          
          <div className="min-w-[120px]">
            <h4 className="font-bold text-white text-sm mb-3" style={{ fontFamily: "var(--font-heading)" }}>Wedding Website</h4>
            <ul className="space-y-2">
              {FOOTER_LINKS["Wedding Website"].map(link => (
                <li key={link.label}>
                  <Link href={link.url} className="text-xs text-zinc-400 hover:text-[#ec4899] transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-[120px]">
            <h4 className="font-bold text-white text-sm mb-3" style={{ fontFamily: "var(--font-heading)" }}>Support</h4>
            <ul className="space-y-2">
              {FOOTER_LINKS["Support"].map(link => (
                <li key={link.label}>
                  <Link href={link.url} className="text-xs text-zinc-400 hover:text-[#ec4899] transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* SEO tag cloud */}
        <div className="border-t pt-6 mb-6" style={{ borderColor: "rgba(255,255,255,0.05)", color: "#8a8a8a", fontSize: 13, lineHeight: 1.8 }}>
          <span className="font-semibold" style={{ color: "#b0b0b0" }}>Explore: </span>
          {["Digital Wedding Invites","Paperless RSVP Websites","Custom Wedding E-cards","Indian Wedding Invitation Templates",
            "Destination Wedding Websites","Animated Event Invitations","Save The Date E-cards","WhatsApp Wedding Invitations",
            "South Indian Marriage Invites","Online Invitation Maker","Bridal Shower E-invites","Tamil Marriage Invitation"].map((tag, i, arr) => (
            <React.Fragment key={tag}>
              <Link href="/templates" className="hover:text-[#ec4899] transition-colors">{tag}</Link>
              {i < arr.length - 1 && "  "}
            </React.Fragment>
          ))}
        </div>

        {/* Footer bottom */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 border-t pt-5" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
          <p className="text-xs text-zinc-500">© 2026 WishMe Invites. All Rights Reserved.</p>
          <img src="/wishmeinvites/pay-icon.webp" alt="Payment Methods" className="h-8 object-contain" />
        </div>
      </div>
    </footer>
  );
}