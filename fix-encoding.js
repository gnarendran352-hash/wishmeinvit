// fix-encoding.js
// Run with: node fix-encoding.js
// Fixes mojibake (double-encoded UTF-8) in all page files

const fs = require('fs');
const path = require('path');

const files = [
  'src/app/rsvp/page.tsx',
  'src/app/e-invites/page.tsx',
  'src/app/wedding-website/page.tsx',
  'src/app/whatsapp-invites/page.tsx',
  'src/app/blog/page.tsx',
];

// Mapping of corrupted sequences to their correct Unicode characters
// These are UTF-8 bytes interpreted as Latin-1, then re-encoded
const fixes = [
  // em dash
  [/Ã¢â‚¬â€"/g, '—'],
  [/Ã¢â‚¬â€œ/g, '\u2014'],
  [/â€"/g, '—'],
  [/â€"/g, '—'],
  // left/right double quotes
  [/â€œ/g, '\u201C'],
  [/â€/g, '\u201D'],
  // apostrophe / right single quote
  [/â€™/g, '\u2019'],
  [/â€˜/g, '\u2018'],
  // ellipsis
  [/â€¦/g, '…'],
  // checkmarks
  [/Ã¢Å"â€œ/g, '✓'],
  [/Ã¢Å"â€"/g, '✗'],
  // copyright symbols
  [/Ã‚Â©/g, '©'],
  [/Â©/g, '©'],
  [/A,Ac/g, '©'],
  [/Ac /g, '© '],
  // middle dot / bullet
  [/Â·/g, '·'],
  // arrows
  [/â†'/g, '→'],
  [/â†"/g, '←'],
  [/â†'/g, '↑'],
  [/â†"/g, '↓'],
  // section dividers in comments
  [/Ã¢â€â‚¬Ã¢â€â‚¬/g, '──'],
  // rupee sign
  [/â‚¹/g, '₹'],
  [/â‚¹/g, '₹'],
  // stars
  [/â˜…/g, '★'],
  [/â­/g, '⭐'],
  // emoji - rings/hearts
  [/ðŸ'(?=[^a-zA-Z])/g, '💍'],
  [/ðŸ'–/g, '💖'],
  // house
  [/ðŸ¡/g, '🏡'],
  // baby bottle
  [/ðŸ¼/g, '🍼'],
  // cake
  [/ðŸŽ‚/g, '🎂'],
  // flower
  [/ðŸŒ¸/g, '🌸'],
  // palette
  [/ðŸŽ¨/g, '🎨'],
  // pencil
  [/âœï¸/g, '✏️'],
  // rocket
  [/ðŸš€/g, '🚀'],
  // lightning
  [/âš¡/g, '⚡'],
  // lock
  [/ðŸ"'/g, '🔒'],
  // phone
  [/ðŸ"±/g, '📱'],
  // globe
  [/ðŸŒ(?=[^a-zA-Z])/g, '🌐'],
  // camera
  [/ðŸ"¸/g, '📸'],
  // envelope
  [/ðŸ'Œ/g, '💌'],
  // music
  [/ðŸŽ¶/g, '🎶'],
  // email envelope
  [/âœ‰ï¸/g, '✉️'],
  // flowers bouquet
  [/ðŸ'(?=\s)/g, '💐'],
  // sparkles
  [/âœ¨/g, '✨'],
  // checkmark circle
  [/âœ…/g, '✅'],
  // hourglass
  [/â³/g, '⏳'],
  // bullet point
  [/â€¢/g, '•'],
  // pound sign
  [/Â£/g, '£'],
  // non-breaking space
  [/Â /g, ' '],
  // registered trademark
  [/Â®/g, '®'],
  // trademark
  [/â„¢/g, '™'],
  // star for rating
  [/4\.9â˜…/g, '4.9★'],
  [/â˜…/g, '★'],
  // checkmark in RSVP buttons
  [/Ã¢Å"â€œ /g, '✓ '],
  [/Ã¢Å"â€" /g, '✗ '],
  // most popular star
  [/â­ Most Popular/g, '⭐ Most Popular'],
  // RSVP envelope button
  [/RSVP Now âœ‰ï¸/g, 'RSVP Now ✉️'],
  // arrows in nav
  [/â†' Home/g, '← Home'],
  [/Create Now â†'/g, 'Create Now →'],
  // home arrow button
  [/â†' /g, '← '],
  // right arrow
  [/â†' /g, '→ '],
];

let totalFixed = 0;

files.forEach(relPath => {
  const fullPath = path.join(__dirname, relPath);
  if (!fs.existsSync(fullPath)) {
    console.log(`SKIP (not found): ${relPath}`);
    return;
  }

  let content = fs.readFileSync(fullPath, 'utf8');
  const original = content;

  fixes.forEach(([pattern, replacement]) => {
    content = content.replace(pattern, replacement);
  });

  if (content !== original) {
    fs.writeFileSync(fullPath, content, 'utf8');
    const count = (original.match(/[Ã¢â‚â€Â]/g) || []).length;
    console.log(`FIXED: ${relPath}`);
    totalFixed++;
  } else {
    console.log(`CLEAN: ${relPath}`);
  }
});

console.log(`\nDone. Fixed ${totalFixed} file(s).`);
