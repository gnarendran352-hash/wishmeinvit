// fix-encoding3.js — clean fix for remaining corrupted chars
const fs = require('fs');

function fixFile(filepath) {
  let src = fs.readFileSync(filepath, 'utf8');
  
  // em-dashes and quotes
  src = src.split('\u00e2\u0080\u0094').join('\u2014'); // â€" -> —
  src = src.split('â€"').join('—');
  src = src.split('â€"').join('—');
  src = src.split('â€œ').join('\u201C');
  src = src.split('â€').join('\u201D');
  src = src.split('â€™').join('\u2019');
  src = src.split('â€˜').join('\u2018');
  
  // dots / copyright
  src = src.split('\u00c2\u00b7').join('\u00b7'); // Â· -> ·
  src = src.split('Â·').join('·');
  src = src.split('Â©').join('©');
  src = src.split('\u00c3\u0082\u00c2\u00a9').join('©');
  
  // arrows
  src = src.split('â†'').join('→');
  src = src.split('â†"').join('←');
  src = src.split('â†" Home').join('← Home');
  src = src.split('â†' Home').join('← Home');
  src = src.split('Create Now â†'').join('Create Now →');
  
  // stars / rating
  src = src.split('â˜…').join('★');
  src = src.split('â­').join('⭐');
  src = src.split('â­ Most Popular').join('⭐ Most Popular');
  
  // rupee
  src = src.split('â‚¹').join('₹');
  
  // checkmarks for RSVP buttons
  src = src.split('Ã¢Å"â€œ').join('✓');
  src = src.split('Ã¢Å"â€"').join('✗');

  // section dividers in JSX comments  
  src = src.split('Ã¢â€â‚¬Ã¢â€â‚¬').join('──');
  
  // sparkles/check/cross
  src = src.split('âœ¨').join('✨');
  src = src.split('âœ…').join('✅');
  src = src.split('â³').join('⏳');
  src = src.split('âœ‰ï¸').join('✉️');
  src = src.split('âœï¸').join('✏️');
  src = src.split('âš¡').join('⚡');

  // emoji - each is a specific UTF-8 sequence mangled as Latin-1
  src = src.split('ðŸ'–').join('💖');
  src = src.split('ðŸ¡').join('🏡');
  src = src.split('ðŸ¼').join('🍼');
  src = src.split('ðŸŽ‚').join('🎂');
  src = src.split('ðŸŒ¸').join('🌸');
  src = src.split('ðŸŽ¨').join('🎨');
  src = src.split('ðŸš€').join('🚀');
  src = src.split('ðŸ"\'').join('🔒');
  src = src.split('ðŸ"±').join('📱');
  src = src.split('ðŸ"¸').join('📸');
  src = src.split('ðŸ'Œ').join('💌');
  src = src.split('ðŸŽ¶').join('🎶');
  src = src.split('ðŸ'¬').join('💬');
  src = src.split('ðŸ"·').join('📷');
  src = src.split('ðŸŽ').join('🎁');
  src = src.split('ðŸ"©').join('📩');
  src = src.split('ðŸ"‚').join('📂');
  src = src.split('ðŸ'').join('💐');
  src = src.split('ðŸ"Œ').join('📌');
  src = src.split('ðŸ'').join('💍');
  src = src.split('ðŸŒ').join('🌐');
  
  // "dY" prefixed broken surrogates - common patterns in whatsapp page
  src = src.split('dYO,').join('👰');
  src = src.split('dY\'?').join('💍');
  src = src.split('dY",').join('📍');
  src = src.split('dY"').join('🔒');
  src = src.split('dY\`.').join('🔒');

  // Non-breaking space
  src = src.split('Â ').join('\u00A0');

  // Specific text fixes
  src = src.split('Digital Invitations Â· Eco-Friendly Â· Instant').join('Digital Invitations · Eco-Friendly · Instant');
  src = src.split('â†' Home').join('← Home');
  src = src.split('RSVP Now âœ‰ï¸').join('RSVP Now ✉️');
  
  // guest list checkmarks (whatsapp / wedding pages)
  src = src.split(' âœ…').join(' ✅');
  src = src.split(' â³').join(' ⏳');
  
  // "â€¢" bullet
  src = src.split('â€¢').join('•');

  fs.writeFileSync(filepath, src, 'utf8');
  console.log('Fixed:', filepath);
}

const files = [
  'src/app/e-invites/page.tsx',
  'src/app/wedding-website/page.tsx',
  'src/app/whatsapp-invites/page.tsx',
];

files.forEach(f => {
  try { fixFile(f); } catch(e) { console.error('Error on', f, e.message); }
});
console.log('All done.');
