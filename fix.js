const fs = require('fs');
let text = fs.readFileSync('src/lib/templateProcessor.ts', 'utf-8');

text = text.replace(
  /const scale = Math.min\(targetW \/ fromW, targetH \/ fromH\);[\s\S]*?const offsetY = \(targetH - \(fromH \* scale\)\) \/ 2;/,
  const scale = Math.min(targetW / fromW, targetH / fromH);\n  const offsetX = (targetW - (fromW * scale)) / 2;\n  const offsetY = (targetH - (fromH * scale)) / 2;\n\n  // Scale that fits entire design into target by stretching independently (no margins)\n  const sX = targetW / fromW;\n  const sY = targetH / fromH;
);

text = text.replace(
  /\/\/ All other objects: uniform scale \+ centered offset[\s\S]*?return o;/m,
  // All other objects: stretch scale to perfectly match target canvas dimensions
    if (typeof o.left === "number") o.left = Math.round(o.left * sX * 100) / 100;
    if (typeof o.top  === "number") o.top  = Math.round(o.top  * sY * 100) / 100;

    if (type === "textbox" || type === "text") {
      if (typeof o.width       === "number") o.width       = Math.round(o.width       * sX);
      if (typeof o.height      === "number") o.height      = Math.round(o.height      * sY);
      if (typeof o.fontSize    === "number") o.fontSize    = Math.round(o.fontSize    * Math.min(sX, sY) * 10) / 10;
      if (typeof o.charSpacing === "number") o.charSpacing = Math.round(o.charSpacing * Math.min(sX, sY) * 10) / 10;
    } else {
      o.scaleX = ((o.scaleX as number) ?? 1) * sX;
      o.scaleY = ((o.scaleY as number) ?? 1) * sY;
    }

    if (typeof o.strokeWidth === "number") o.strokeWidth = Math.round(o.strokeWidth * Math.min(sX, sY) * 100) / 100;

    return o;
);

fs.writeFileSync('src/lib/templateProcessor.ts', text);
