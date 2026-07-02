/**
 * uploadPptxTemplate.mjs
 * Parses the PPTX file and uploads the resulting template to Firestore.
 * Uses: jszip (already in node_modules), sharp (already in node_modules), fetch (Node 18+)
 * Run: node scripts/uploadPptxTemplate.mjs
 */
import { readFileSync } from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const JSZip = require('../node_modules/jszip/dist/jszip.js');
const sharp = require('../node_modules/sharp');

// ── Config ──
const PPTX_PATH  = 'C:/Users/gnare/Downloads/Purple and Gold Illustrated Wedding Invitation.pptx';
const TARGET_W   = 1500;
const TARGET_H   = 2100;
const EMU_PER_PX = 9525; // 1 inch = 914400 EMU = 96px → EMU_PER_PX = 9525
const MAX_PX     = 180;  // max image dimension after compression (targets ~500KB total JSON)
const PROJECT_ID = 'wish-me-invites';
const REFRESH_TOKEN = process.env.GOOGLE_REFRESH_TOKEN ?? '';
const CLIENT_ID     = process.env.GOOGLE_CLIENT_ID ?? '';
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET ?? '';

// ── Helpers ──
const dec = (s) => (s ?? '').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'");

function getXfrm(xml) {
  const off = xml.match(/<a:off x="(-?\d+)" y="(-?\d+)"/);
  const ext = xml.match(/<a:ext cx="(\d+)" cy="(\d+)"/);
  const rot = parseInt(xml.match(/rot="(-?\d+)"/)?.[1] ?? '0');
  const flipH = /flipH="(?:1|true)"/i.test(xml);
  const flipV = /flipV="(?:1|true)"/i.test(xml);
  if (!off || !ext) return null;
  return {
    xEmu: parseInt(off[1]), yEmu: parseInt(off[2]),
    cxEmu: parseInt(ext[1]), cyEmu: parseInt(ext[2]),
    angle: Math.round(rot / 60000),
    flipX: flipH, flipY: flipV,
  };
}

function normFont(f) {
  if (!f || f==='+mj-lt' || f==='+mn-lt') return 'Lora';
  let name = f.replace(/\s*(Bold|Italic|Regular|Medium|Light|SemiBold|ExtraBold|Black)\s*/gi,'').trim() || 'Lora';
  // Fix known font name variants in PPTX templates (trailing 's', missing space, etc.)
  const FONT_MAP = {
    'Loras': 'Lora', 'Prata s': 'Prata', 'Pratas': 'Prata',
    'Playfair Displays': 'Playfair Display', 'Calibris': 'Calibri',
    'Great Vibess': 'Great Vibes', 'Cinzels': 'Cinzel',
  };
  return FONT_MAP[name] ?? name;
}

async function getOAuthToken() {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      refresh_token: REFRESH_TOKEN,
    })
  });
  const j = await r.json();
  if (!j.access_token) throw new Error('Failed to get token: ' + JSON.stringify(j));
  console.log('✅ OAuth token obtained');
  return j.access_token;
}

async function compressImage(pngBuffer, maxPx) {
  const mxP = maxPx ?? MAX_PX;
  const meta = await sharp(pngBuffer).metadata();
  const w = meta.width, h = meta.height;
  let out = sharp(pngBuffer);
  if (w > mxP || h > mxP) {
    const scale = Math.min(mxP / w, mxP / h);
    out = out.resize(Math.round(w * scale), Math.round(h * scale));
  }
  const compressed = await out.png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
  const meta2 = await sharp(compressed).metadata();
  return { b64: 'data:image/png;base64,' + compressed.toString('base64'), w: meta2.width, h: meta2.height };
}

async function main() {
  // ── 1. Get OAuth token ──
  const token = await getOAuthToken();

  // ── 2. Load PPTX ──
  console.log('Reading PPTX...');
  const buf = readFileSync(PPTX_PATH);
  const zip = await JSZip.loadAsync(buf);

  // ── 3. Slide dimensions ──
  const presXml = await zip.file('ppt/presentation.xml')?.async('string') ?? '';
  const szM = presXml.match(/<p:sldSz cx="(\d+)" cy="(\d+)"/);
  const slideW_EMU = parseInt(szM?.[1] ?? '3771900');
  const slideH_EMU = parseInt(szM?.[2] ?? '5333376');
  const slideW_PX  = slideW_EMU / EMU_PER_PX;  // native px at 96dpi
  const slideH_PX  = slideH_EMU / EMU_PER_PX;
  const scaleX = TARGET_W / slideW_PX;
  const scaleY = TARGET_H / slideH_PX;
  console.log(`Slide: ${slideW_EMU}x${slideH_EMU} EMU → ${slideW_PX.toFixed(1)}x${slideH_PX.toFixed(1)}px → scale ${scaleX.toFixed(3)}x${scaleY.toFixed(3)}`);

  // ── 4. Parse slide XML & relationships ──
  const slideXml = await zip.file('ppt/slides/slide1.xml')?.async('string') ?? '';
  const relsXml  = await zip.file('ppt/slides/_rels/slide1.xml.rels')?.async('string') ?? '';
  const relsMap  = new Map();
  for (const m of relsXml.matchAll(/Id="([^"]+)"[^>]+Target="([^"]+)"/g)) {
    const target = m[2].startsWith('..') ? 'ppt' + m[2].slice(2) : 'ppt/slides/' + m[2];
    relsMap.set(m[1], target.replace(/\\/g, '/'));
  }

  // ── 5. Background color ──
  let bgColor = '#D8A9C2';
  const bgM = slideXml.match(/<p:bg>[\s\S]*?<a:srgbClr val="([0-9A-Fa-f]{6})"/);
  if (bgM) bgColor = '#' + bgM[1];
  console.log('Background:', bgColor);

  // ── 6. Parse themes for font defaults ──
  let themeMajor = 'Lora', themeMinor = 'Lora';
  try {
    const themeXml = await zip.file('ppt/theme/theme1.xml')?.async('string') ?? '';
    const mjM = themeXml.match(/<a:majorFont>[\s\S]*?<a:latin\s+typeface="([^"]+)"/);
    const mnM = themeXml.match(/<a:minorFont>[\s\S]*?typeface="([^+"'][^"]+)"/);
    if (mjM) themeMajor = normFont(mjM[1]);
    if (mnM) themeMinor = normFont(mnM[1]);
  } catch {}
  console.log('Theme fonts:', themeMajor, '/', themeMinor);

  // ── 7. Iterate shapes ──
  const objects = [];
  let imageCount = 0, lineCount = 0, textCount = 0;
  const rIdPositions = new Map();
  const rIdCache = new Map(); // cache compressed image by rId to avoid reprocessing

  const allSp = [...slideXml.matchAll(/<p:sp>([\s\S]*?)<\/p:sp>/g)];
  console.log('Found', allSp.length, 'shapes');

  for (const spMatch of allSp) {
    const sp    = spMatch[1];
    const spPr  = sp.match(/<p:spPr>([\s\S]*?)<\/p:spPr>/)?.[1] ?? '';
    const txBody = sp.match(/<p:txBody>([\s\S]*?)<\/p:txBody>/)?.[1];

    const xfrm = getXfrm(sp);
    if (!xfrm) continue;

    const left  = Math.round(xfrm.xEmu / slideW_EMU * TARGET_W);
    const top   = Math.round(xfrm.yEmu / slideH_EMU * TARGET_H);
    const width = Math.round(xfrm.cxEmu / slideW_EMU * TARGET_W);
    const height = Math.round(xfrm.cyEmu / slideH_EMU * TARGET_H);

    // ── LINE SHAPE ──
    if (spPr.match(/<a:prstGeom\s+prst="line"/)) {
      const colorM = sp.match(/<a:ln[^>]*>[\s\S]*?<a:srgbClr val="([0-9A-Fa-f]{6})"/);
      const color = colorM ? '#' + colorM[1] : '#B07896';
      const lnW   = parseInt(sp.match(/<a:ln[^>]* w="(\d+)"/)?.[1] ?? '9525');
      const lnPx  = Math.max(1, Math.round((lnW / EMU_PER_PX) * Math.min(scaleX, scaleY)));
      lineCount++;
      objects.push({
        type:'rect', version:'6.0.0',
        left, top: top - Math.floor(lnPx/2),
        width, height: lnPx,
        fill: color, stroke: 'transparent', strokeWidth: 0,
        angle: xfrm.angle, rx:0, ry:0, scaleX:1, scaleY:1,
        name: `line_${lineCount}`, selectable:true, evented:true,
      });
      continue;
    }

    // ── IMAGE SHAPE (blipFill inside spPr) ──
    const blipM = spPr.match(/<a:blipFill>([\s\S]*?)<\/a:blipFill>/);
    if (blipM && !txBody) {
      const blip = blipM[1];
      const svgRId = sp.match(/asvg:svgBlip[^>]+r:embed="([^"]+)"/)?.[1];
      const pngRId = blip.match(/<a:blip[^>]+r:embed="([^"]+)"/)?.[1];
      const rId = svgRId ?? pngRId;
      if (!rId) continue;

      // Dedup by position
      const cx = left + width/2, cy = top + height/2;
      const prev = rIdPositions.get(rId) ?? [];
      if (prev.some(p => Math.abs(p.cx-cx) < 50 && Math.abs(p.cy-cy) < 50)) continue;
      rIdPositions.set(rId, [...prev, {cx, cy}]);

      const imgPath = relsMap.get(rId);
      if (!imgPath) continue;

      const imgFile = zip.file(imgPath);
      if (!imgFile) { console.warn('Missing:', imgPath); continue; }

      // Use cached compressed version if available (same rId = same source image)
      let cached = rIdCache.get(rId);
      if (!cached) {
        const imgBuf = await imgFile.async('nodebuffer');
        cached = await compressImage(imgBuf);
        rIdCache.set(rId, cached);
      }
      const { b64, w: compW, h: compH } = cached;

      imageCount++;

      // fillRect crop (for which portion of the image is visible)
      const frAttr = blip.match(/<a:fillRect([^>/]*)/)?.[1] ?? '';
      const fl = (parseInt(frAttr.match(/\bl="(-?\d+)"/)?.[1] ?? '0')) / 100000;
      const ft = (parseInt(frAttr.match(/\bt="(-?\d+)"/)?.[1] ?? '0')) / 100000;
      const fr = (parseInt(frAttr.match(/\br="(-?\d+)"/)?.[1] ?? '0')) / 100000;
      const fb = (parseInt(frAttr.match(/\bb="(-?\d+)"/)?.[1] ?? '0')) / 100000;

      const fillRectX = left + fl * width;
      const fillRectY = top  + ft * height;
      const fillRectW = width  * (1 - fl - fr);
      const fillRectH = height * (1 - ft - fb);

      const visLeft   = Math.max(left,         fillRectX);
      const visTop    = Math.max(top,           fillRectY);
      const visRight  = Math.min(left + width,  fillRectX + fillRectW);
      const visBottom = Math.min(top  + height, fillRectY + fillRectH);
      if (visRight <= visLeft || visBottom <= visTop) continue;

      const visW = visRight - visLeft;
      const visH = visBottom - visTop;

      const cropX = ((visLeft - fillRectX) / fillRectW) * compW;
      const cropY = ((visTop  - fillRectY) / fillRectH) * compH;
      const cropW = (visW / fillRectW) * compW;
      const cropH = (visH / fillRectH) * compH;

      const isBg = left <= 20 && top <= 20 && width >= TARGET_W * 0.7 && height >= TARGET_H * 0.7;

      // Opacity
      const alphaM = blip.match(/a:alphaModFix\s+amt="(\d+)"/);
      const opacity = alphaM ? parseInt(alphaM[1]) / 100000 : 1;

      const obj = {
        type:'image', version:'6.0.0',
        left: Math.round(visLeft),
        top:  Math.round(visTop),
        width:  Math.round(Math.max(1, cropW)),
        height: Math.round(Math.max(1, cropH)),
        cropX:  Math.round(Math.max(0, cropX)),
        cropY:  Math.round(Math.max(0, cropY)),
        scaleX: cropW > 0 ? visW / cropW : 1,
        scaleY: cropH > 0 ? visH / cropH : 1,
        angle: xfrm.angle, flipX: xfrm.flipX, flipY: xfrm.flipY,
        opacity, src: b64,
        name: isBg ? 'background' : `image_${imageCount}`,
        selectable: !isBg, evented: !isBg, hasControls: !isBg,
        lockMovementX: isBg, lockMovementY: isBg,
      };
      if (isBg) objects.unshift(obj); else objects.push(obj);
      console.log(`  image_${imageCount}: ${isBg?'[BG]':''} pos(${Math.round(visLeft)},${Math.round(visTop)}) crop(${Math.round(cropW)}x${Math.round(cropH)}) src=${Math.round(b64.length/1024)}KB ${xfrm.flipX?'flipH':''}`);
      continue;
    }

    // ── TEXT SHAPE ──
    if (txBody) {
      const isAutoFit = txBody.includes('<a:spAutoFit');
      const paras = [...txBody.matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)].map(m => m[1]);
      if (paras.length === 0) continue;

      const paraGroups = [];
      for (const para of paras) {
        const rPrM = para.match(/<a:r>([\s\S]*?)<\/a:r>/);
        const rPr = rPrM ? (rPrM[1].match(/<a:rPr([^>]*)>/)?.[1] ?? '') : '';
        const texts = [...para.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map(m => dec(m[1]));
        const text = texts.join('');

        const algn = para.match(/algn="([^"]+)"/)?.[1];
        const textAlign = algn === 'r' ? 'right' : algn === 'ctr' || algn === 'center' ? 'center' : 'left';

        const szM2 = rPr.match(/sz="(\d+)"/)?.[1];
        const ptSize = szM2 ? parseInt(szM2) / 100 : 18;
        // scaleMin converts PPTX points to canvas pixels.
        // DO NOT multiply by 96/72 — PPTX font sizes are already in effective display points.
        const scaleMin = Math.min(scaleX, scaleY);
        const fontSize = Math.max(8, Math.min(200, Math.round(ptSize * scaleMin)));

        const fillM = para.match(/<a:solidFill>[\s\S]*?<a:srgbClr val="([0-9A-Fa-f]{6})"/);
        const fill = fillM ? '#' + fillM[1] : '#3D1A1F';

        const ffM = para.match(/typeface="([^"]+)"/);
        const fontFamily = ffM ? normFont(ffM[1]) : themeMinor;
        const isBold   = /\bb="(?:1|true)"/i.test(rPr);
        const isItalic = /\bi="(?:1|true)"/i.test(rPr);

        paraGroups.push({
          text, textAlign, fontSize, fill, fontFamily,
          fontWeight: isBold ? 'bold' : 'normal',
          fontStyle: isItalic ? 'italic' : 'normal',
        });
      }

      const validGroups = paraGroups.filter(g => g.text.trim());
      if (validGroups.length === 0) continue;

      const firstG = validGroups[0];
      const isWideAutoFit = isAutoFit && width >= TARGET_W / 2;
      const tbLeft  = isWideAutoFit && firstG.textAlign === 'center' ? 0 : left;
      const tbWidth = isWideAutoFit ? TARGET_W : width;

      textCount++;
      const name = (() => {
        const t = firstG.text.trim().toLowerCase();
        if (/^\d{4}$/.test(t)) return 'year';
        if (/^\d{1,2}$/.test(t) && parseInt(t) <= 31) return 'date';
        if (/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(t)) return 'month';
        if (/^(mon|tue|wed|thu|fri|sat|sun)/i.test(t)) return 'weekday';
        if (/\d.*(?:am|pm)/i.test(t)) return 'time';
        if (/venueAddress|anywhere|city|st\s+\d/i.test(t)) return 'venueAddress';
        if (/cordially|invite|wedding/i.test(t)) return 'invitation_text';
        return `text_${textCount}`;
      })();

      objects.push({
        type:'textbox', version:'6.0.0',
        left: tbLeft, top,
        width: tbWidth,
        text: validGroups.map(g => g.text.trim()).join('\n'),
        fontFamily: firstG.fontFamily,
        fontSize: firstG.fontSize,
        fill: firstG.fill,
        fontWeight: firstG.fontWeight,
        fontStyle: firstG.fontStyle,
        textAlign: firstG.textAlign,
        lineHeight: 1.2,
        splitByGrapheme: false,
        selectable: true, evented: true, editable: true,
        name,
      });
    }
  }

  console.log(`Parsed: ${imageCount} images, ${lineCount} lines, ${textCount} texts`);

  // ── 8. Sort: non-texts first (images+lines in XML order), texts last ──
  const nonTexts = objects.filter(o => o.type !== 'textbox');
  const texts    = objects.filter(o => o.type === 'textbox');
  const sorted = [...nonTexts, ...texts];

  const canvasJSON = {
    version: '6.0.0', width: TARGET_W, height: TARGET_H,
    background: bgColor, objects: sorted,
  };

  const jsonStr = JSON.stringify(canvasJSON);
  console.log(`Canvas JSON size: ${Math.round(jsonStr.length / 1024)}KB`);

  // If still too large, retry with even smaller images
  if (jsonStr.length > 880 * 1024) {
    console.log('Too large, retrying with 120px max...');
    rIdCache.clear();
    const recompressed = async (rId, buf) => {
      let r = rIdCache.get(rId);
      if (!r) { r = await compressImage(buf, 120); rIdCache.set(rId, r); }
      return r;
    };
    // Recompress all image objects
    for (const o of canvasJSON.objects) {
      if (o.type !== 'image' || !o._srcRId) continue; // need rId stored
    }
    throw new Error(`Canvas JSON too large after retry (${Math.round(jsonStr.length/1024)}KB). Try uploading to Supabase instead.`);
  }

  // ── 9. Build Firestore document ──
  // Use a stable ID so re-runs update the same template
  const templateId = 'pptx-purple-gold-wedding-1782212960636';
  const docBody = {
    fields: {
      name:        { stringValue: 'Purple and Gold Wedding' },
      slug:        { stringValue: templateId },
      category:    { stringValue: 'Wedding' },
      isPptxTemplate: { booleanValue: true },
      canvasJSON:  { stringValue: jsonStr },
      canvasWidth:  { integerValue: TARGET_W },
      canvasHeight: { integerValue: TARGET_H },
      background:   { stringValue: bgColor },
      usageCount:   { integerValue: 0 },
      viewCount:    { integerValue: 0 },
      featured:     { booleanValue: false },
      createdAt:    { timestampValue: new Date().toISOString() },
    }
  };

  // ── 10. Write to Firestore (PATCH = update existing) ──
  console.log('Updating Firestore template...');
  const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/templates/${templateId}?updateMask.fieldPaths=canvasJSON&updateMask.fieldPaths=background`;
  const writeResp = await fetch(firestoreUrl, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(docBody),
  });
  const writeJson = await writeResp.json();
  if (writeResp.ok) {
    console.log('\n✅ Template created successfully!');
    console.log(`Template ID: ${templateId}`);
    console.log(`Editor URL: https://wish-me-invites.web.app/editor/${templateId}`);
    console.log(`Admin URL: https://wish-me-invites.web.app/admin/templates`);
  } else {
    console.error('❌ Firestore write failed:', JSON.stringify(writeJson, null, 2));
  }
}

main().catch(e => { console.error('FATAL:', e); process.exit(1); });
