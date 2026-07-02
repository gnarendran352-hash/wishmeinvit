const fs = require('fs');
let lines = fs.readFileSync('src/app/admin/templates/TemplatesAdmin.tsx', 'utf8').split('\n');

const replacement = [
"  // Visibility listener",
"  useEffect(() => {",
"    if (!authed) return;",
"    const onVisibility = () => {",
"      if (document.visibilityState === 'visible') load();",
"    };",
"    document.addEventListener('visibilitychange', onVisibility);",
"    return () => document.removeEventListener('visibilitychange', onVisibility);",
"  }, [authed, load]);"
];

// 1-indexed lines 1164 to 1192 corresponds to index 1163 to 1191
lines.splice(1163, 29, ...replacement);

fs.writeFileSync('src/app/admin/templates/TemplatesAdmin.tsx', lines.join('\n'));
