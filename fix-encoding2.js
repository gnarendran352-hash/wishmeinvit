// fix-encoding2.js — targeted fix for remaining corrupted chars
const fs = require('fs');

function fixFile(filepath) {
  let src = fs.readFileSync(filepath, 'utf8');
  
  // Fix em-dashes (â€" and variants)
  src = src.replace(/â€"/g, '—');
  src = src.replace(/â€"/g, '—');
  src = src.replace(/â€"/g, '—');
  
  // Fix middle dot / bullet
  src = src.replace(/Â·/g, '·');
  
  // Fix copyright
  src = src.replace(/Â©/g, '©');
  src = src.replace(/Ã‚Â©/g, '©');
  src = src.replace(/A,Ac /g, '© ');
  
  // Fix left arrow
  src = src.replace(/â†'/g, '→');
  src = src.replace(/â†"/g, '←');
  
  // Fix star
  src = src.replace(/â˜…/g, '★');
  src = src.replace(/â­/g, '⭐');
  
  // Fix rupee
  src = src.replace(/â‚¹/g, '₹');

  // Fix corrupted emoji sequences that are multi-byte surrogates  
  // Wedding ring: ðŸ' followed by non-alpha
  src = src.replace(/ðŸ'(?=["\s,}])/g, '💍');
  // Pink heart
  src = src.replace(/ðŸ'–/g, '💖');
  // House
  src = src.replace(/ðŸ¡/g, '🏡');
  // Baby bottle
  src = src.replace(/ðŸ¼/g, '🍼');
  // Cake
  src = src.replace(/ðŸŽ‚/g, '🎂');
  // Flower
  src = src.replace(/ðŸŒ¸/g, '🌸');
  // Palette
  src = src.replace(/ðŸŽ¨/g, '🎨');
  // Pencil
  src = src.replace(/âœï¸/g, '✏️');
  // Rocket
  src = src.replace(/ðŸš€/g, '🚀');
  // Lightning
  src = src.replace(/âš¡/g, '⚡');
  // Lock
  src = src.replace(/ðŸ"'/g, '🔒');
  // Phone
  src = src.replace(/ðŸ"±/g, '📱');
  // Globe
  src = src.replace(/ðŸŒ(?=["\s,}])/g, '🌐');
  // Camera
  src = src.replace(/ðŸ"¸/g, '📸');
  // Envelope
  src = src.replace(/ðŸ'Œ/g, '💌');
  // Musical notes
  src = src.replace(/ðŸŽ¶/g, '🎶');
  // Email envelope
  src = src.replace(/âœ‰ï¸/g, '✉️');
  // Cherry blossom (alternate)
  src = src.replace(/ðŸŒ¸/g, '🌸');
  // Sparkles
  src = src.replace(/âœ¨/g, '✨');
  // Checkmark circle
  src = src.replace(/âœ…/g, '✅');
  // Hourglass
  src = src.replace(/â³/g, '⏳');
  // Most Popular star badge
  src = src.replace(/â­ Most Popular/g, '⭐ Most Popular');
  // Photo icon
  src = src.replace(/ðŸ"¸/g, '📸');
  // Flowers bouquet
  src = src.replace(/ðŸ'/g, '💐');
  // RSVP with envelope
  src = src.replace(/RSVP Now âœ‰ï¸/g, 'RSVP Now ✉️');
  // Navigation arrows
  src = src.replace(/â†' Home/g, '← Home');
  src = src.replace(/Create Now â†'/g, 'Create Now →');
  // WhatsApp double check ticks
  src = src.replace(/ðŸ"¬/g, '📬');
  // Checkmarks in RSVP buttons (already a string)
  src = src.replace(/Ã¢Å"â€œ/g, '✓');
  src = src.replace(/Ã¢Å"â€"/g, '✗');
  // Section comment dividers
  src = src.replace(/Ã¢â€â‚¬Ã¢â€â‚¬/g, '──');
  // "Live in 2 mins" emoji  
  src = src.replace(/âš¡/g, '⚡');
  // Digital experience globe emoji in badge
  src = src.replace(/ðŸŒ Digital/g, '🌐 Digital');
  // Trust badge emojis
  src = src.replace(/"âš¡"/g, '"⚡"');
  src = src.replace(/"ðŸ"'"/g, '"🔒"');
  src = src.replace(/"ðŸ"±"/g, '"📱"');
  // Emoji in gallery strip
  src = src.replace(/\"ðŸ"¸\"/g, '"📸"');
  src = src.replace(/\"ðŸŒ¸\"/g, '"🌸"');
  src = src.replace(/\"ðŸ'Œ\"/g, '"💌"');
  src = src.replace(/\"ðŸŽ¶\"/g, '"🎶"');
  // Guest list checkmarks / hourglasses
  src = src.replace(/ âœ…/g, ' ✅');
  src = src.replace(/ â³/g, ' ⏳');
  // WhatsApp message double tick
  src = src.replace(/ðŸ'¬/g, '💬');
  // Double check ticks
  src = src.replace(/ðŸ'¬/g, '💬');
  // Photo emoji variants
  src = src.replace(/ðŸ"·/g, '📷');
  // Party / gift
  src = src.replace(/ðŸŽ/g, '🎁');
  // Section dividers in JSX comments
  src = src.replace(/A\u{fffd}\"?\u{fffd}?,\u{fffd}?A\u{fffd}\"?\u{fffd}?,\u{fffd}?/gu, '──');
  
  // WhatsApp specific: "dY" sequences (broken surrogates from emoji)
  // These are surrogate-pair fragments that didn't decode properly
  // Replace common patterns
  src = src.replace(/dYO,/g, '👰');  // bride
  src = src.replace(/dY'?/g, '💍');   // ring
  src = src.replace(/dY",/g, '📍');   // location pin  
  src = src.replace(/dY"'?/g, '🔒');  // lock
  src = src.replace(/dY"�/g, '📱');   // phone
  // Whatsapp time ticks
  src = src.replace(/\u{fffd}o"\u{fffd}o"/gu, '✓✓');
  src = src.replace(/ðŸ"©/g, '📩');
  
  // Fix non-breaking space sequence
  src = src.replace(/Â /g, '\u00A0');
  
  // Fix "â†' Home" and similar navigation
  src = src.replace(/â†' /g, '← ');
  
  fs.writeFileSync(filepath, src, 'utf8');
  console.log('Fixed:', filepath);
}

const files = [
  'src/app/e-invites/page.tsx',
  'src/app/wedding-website/page.tsx',
  'src/app/whatsapp-invites/page.tsx',
];

files.forEach(f => fixFile(f));
console.log('All done.');
