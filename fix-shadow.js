const fs = require('fs');

const path = 'C:\\Users\\gnare\\Downloads\\wedinvt\\src\\lib\\pptxParser.ts';
let content = fs.readFileSync(path, 'utf8');

// 1. Fix extractShadow
content = content.replace(
  /return \{\s*type: "drop-shadow",\s*color,\s*blur: ([^,]+),\s*offsetX: ([^,]+),\s*offsetY: ([^,]+),\s*affectStroke: false,\s*nonScaling: false,\s*id: "shadow-1",\s*opacity: alpha,\s*\};/m,
  `// Convert hex color to rgba using alpha
    let finalColor = color;
    if (color.startsWith("#") && color.length === 7) {
      const r = parseInt(color.slice(1,3), 16);
      const g = parseInt(color.slice(3,5), 16);
      const b = parseInt(color.slice(5,7), 16);
      finalColor = \`rgba(\${r},\${g},\${b},\${alpha})\`;
    }
    return {
      color: finalColor,
      blur: $1,
      offsetX: $2,
      offsetY: $3,
    };`
);

// 2. Replace filters with shadow
content = content.replace(/\.\.\.\(shadow \? \{ filters: \[shadow\] \} : \{\}\)/g, '...(shadow ? { shadow } : {})');
content = content.replace(/if \(shadow\) base\.filters = \[shadow\];/g, 'if (shadow) base.shadow = shadow;');

fs.writeFileSync(path, content);
console.log('Successfully updated shadow logic!');
