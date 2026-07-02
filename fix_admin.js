const fs = require('fs');
let content = fs.readFileSync('src/app/admin/templates/TemplatesAdmin.tsx', 'utf8');

// fix the escaped quotes added by multi_replace
content = content.replace(/\\"/g, '"');

// replace onSnapshot block
const regex = /\/\/ ── Firestore onSnapshot: real-time template sync across all admin sessions ──[\s\S]*?\}, \[authed, load\]\);/;
if (regex.test(content)) {
  const replacement = `  // ── Tab visibility: re-sync on tab focus as a safety net ──
  useEffect(() => {
    if (!authed) return;
    const onVisibility = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [authed, load]);`;
  content = content.replace(regex, replacement);
  fs.writeFileSync('src/app/admin/templates/TemplatesAdmin.tsx', content);
  console.log('Fixed onSnapshot');
} else {
  console.log('Could not find onSnapshot useEffect to replace');
  fs.writeFileSync('src/app/admin/templates/TemplatesAdmin.tsx', content);
}
