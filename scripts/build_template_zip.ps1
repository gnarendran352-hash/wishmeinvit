# ── Build indian_wedding_v4.zip with correct 1024x1024 image dimensions ──
# All PNGs are 1024x1024 (confirmed via System.Drawing)

$outDir   = "C:\Users\gnare\Downloads\wedinvt\scripts\template_build"
$assetsDir = "$outDir\assets"
$zipOut   = "C:\Users\gnare\Downloads\indian_wedding_v4.zip"
$brainDir = "C:\Users\gnare\.gemini\antigravity\brain\8659e503-55a9-4899-ac43-ba37faa5ba9e"

# Clean build dir
if (Test-Path $outDir) { Remove-Item $outDir -Recurse -Force }
New-Item -ItemType Directory -Path $assetsDir -Force | Out-Null

# ── Copy assets ──
Copy-Item "$brainDir\indian_bg_full_1781964389338.png"  "$assetsDir\bg.png"
Copy-Item "$brainDir\wedding_flowers_1781961765219.png" "$assetsDir\flower.png"
Copy-Item "$brainDir\wedding_kalash_1781961787586.png"  "$assetsDir\kalash.png"
Copy-Item "$brainDir\canva_wedding_preview_1781961845523.png" "$outDir\preview.png"

Write-Host "Assets copied."

# ── template.json ──
# Canvas coordinate space: 1080x1920
# All images: 1024x1024 actual PNG size
# bg-image: cover fills 1080x1920 (cover-fill in editor corrects aspect ratio)
# flower:   top banner full width, 280px tall
# kalash:   centered decoration 320x320px at top-center
$templateJson = @'
{
  "version": "6.0.0",
  "width": 1080,
  "height": 1920,
  "background": "#FBF0E3",
  "objects": [
    {
      "type": "image",
      "version": "6.0.0",
      "name": "bg-image",
      "src": "assets/bg.png",
      "width": 1024,
      "height": 1024,
      "scaleX": 1.0547,
      "scaleY": 1.875,
      "left": 0,
      "top": 0,
      "angle": 0,
      "opacity": 1,
      "crossOrigin": "anonymous",
      "selectable": false,
      "evented": false,
      "hasControls": false
    },
    {
      "type": "image",
      "version": "6.0.0",
      "name": "flower-top",
      "src": "assets/flower.png",
      "width": 1024,
      "height": 1024,
      "scaleX": 1.0547,
      "scaleY": 0.2734,
      "left": 0,
      "top": 0,
      "angle": 0,
      "opacity": 1,
      "crossOrigin": "anonymous",
      "selectable": true,
      "evented": true,
      "hasControls": true
    },
    {
      "type": "image",
      "version": "6.0.0",
      "name": "flower-bottom",
      "src": "assets/flower.png",
      "width": 1024,
      "height": 1024,
      "scaleX": 1.0547,
      "scaleY": 0.2734,
      "left": 0,
      "top": 1640,
      "angle": 180,
      "opacity": 1,
      "crossOrigin": "anonymous",
      "selectable": true,
      "evented": true,
      "hasControls": true
    },
    {
      "type": "image",
      "version": "6.0.0",
      "name": "kalash",
      "src": "assets/kalash.png",
      "width": 1024,
      "height": 1024,
      "scaleX": 0.3125,
      "scaleY": 0.3125,
      "left": 380,
      "top": 200,
      "angle": 0,
      "opacity": 1,
      "crossOrigin": "anonymous",
      "selectable": true,
      "evented": true,
      "hasControls": true
    },
    {
      "type": "textbox",
      "version": "6.0.0",
      "name": "brideName",
      "text": "Bride Name",
      "left": 140,
      "top": 650,
      "width": 800,
      "height": 80,
      "fontSize": 72,
      "fontFamily": "Great Vibes",
      "fontWeight": "normal",
      "fill": "#8B1A1A",
      "textAlign": "center",
      "selectable": true,
      "evented": true,
      "editable": true
    },
    {
      "type": "textbox",
      "version": "6.0.0",
      "name": "weds",
      "text": "&",
      "left": 440,
      "top": 730,
      "width": 200,
      "height": 80,
      "fontSize": 60,
      "fontFamily": "Cormorant Garamond",
      "fontWeight": "normal",
      "fill": "#8B1A1A",
      "textAlign": "center",
      "selectable": true,
      "evented": true,
      "editable": true
    },
    {
      "type": "textbox",
      "version": "6.0.0",
      "name": "groomName",
      "text": "Groom Name",
      "left": 140,
      "top": 810,
      "width": 800,
      "height": 80,
      "fontSize": 72,
      "fontFamily": "Great Vibes",
      "fontWeight": "normal",
      "fill": "#8B1A1A",
      "textAlign": "center",
      "selectable": true,
      "evented": true,
      "editable": true
    },
    {
      "type": "rect",
      "version": "6.0.0",
      "name": "divider-top",
      "left": 200,
      "top": 960,
      "width": 680,
      "height": 2,
      "fill": "#D4AF37",
      "opacity": 0.6,
      "selectable": true,
      "evented": true
    },
    {
      "type": "textbox",
      "version": "6.0.0",
      "name": "invite-line",
      "text": "cordially invite you to their wedding",
      "left": 140,
      "top": 980,
      "width": 800,
      "height": 50,
      "fontSize": 34,
      "fontFamily": "Cormorant Garamond",
      "fontWeight": "normal",
      "fontStyle": "italic",
      "fill": "#5C3317",
      "textAlign": "center",
      "selectable": true,
      "evented": true,
      "editable": true
    },
    {
      "type": "textbox",
      "version": "6.0.0",
      "name": "weddingDate",
      "text": "Sunday, December 25, 2025",
      "left": 140,
      "top": 1080,
      "width": 800,
      "height": 70,
      "fontSize": 48,
      "fontFamily": "Playfair Display",
      "fontWeight": "bold",
      "fill": "#8B1A1A",
      "textAlign": "center",
      "selectable": true,
      "evented": true,
      "editable": true
    },
    {
      "type": "textbox",
      "version": "6.0.0",
      "name": "weddingTime",
      "text": "at 7:00 PM",
      "left": 140,
      "top": 1160,
      "width": 800,
      "height": 50,
      "fontSize": 38,
      "fontFamily": "Cormorant Garamond",
      "fontWeight": "normal",
      "fill": "#5C3317",
      "textAlign": "center",
      "selectable": true,
      "evented": true,
      "editable": true
    },
    {
      "type": "rect",
      "version": "6.0.0",
      "name": "divider-bottom",
      "left": 200,
      "top": 1230,
      "width": 680,
      "height": 2,
      "fill": "#D4AF37",
      "opacity": 0.6,
      "selectable": true,
      "evented": true
    },
    {
      "type": "textbox",
      "version": "6.0.0",
      "name": "at-label",
      "text": "at",
      "left": 140,
      "top": 1250,
      "width": 800,
      "height": 45,
      "fontSize": 32,
      "fontFamily": "Cormorant Garamond",
      "fontStyle": "italic",
      "fill": "#5C3317",
      "textAlign": "center",
      "selectable": true,
      "evented": true,
      "editable": true
    },
    {
      "type": "textbox",
      "version": "6.0.0",
      "name": "venueName",
      "text": "The Grand Celebration Hall",
      "left": 140,
      "top": 1310,
      "width": 800,
      "height": 70,
      "fontSize": 46,
      "fontFamily": "Playfair Display",
      "fontWeight": "bold",
      "fill": "#8B1A1A",
      "textAlign": "center",
      "selectable": true,
      "evented": true,
      "editable": true
    },
    {
      "type": "textbox",
      "version": "6.0.0",
      "name": "venueAddress",
      "text": "123 Wedding Avenue, Mumbai",
      "left": 140,
      "top": 1400,
      "width": 800,
      "height": 60,
      "fontSize": 36,
      "fontFamily": "Cormorant Garamond",
      "fontWeight": "normal",
      "fill": "#5C3317",
      "textAlign": "center",
      "selectable": true,
      "evented": true,
      "editable": true
    }
  ]
}
'@

$templateJson | Out-File -FilePath "$outDir\template.json" -Encoding UTF8 -NoNewline

# ── config.json ──
$configJson = @'
{
  "name": "Indian Wedding Gold",
  "category": "Wedding",
  "tags": ["indian", "gold", "traditional", "floral", "mandap"],
  "version": "4.0"
}
'@
$configJson | Out-File -FilePath "$outDir\config.json" -Encoding UTF8 -NoNewline

Write-Host "JSON files written."

# ── Create ZIP ──
if (Test-Path $zipOut) { Remove-Item $zipOut -Force }
Compress-Archive -Path "$outDir\*" -DestinationPath $zipOut -CompressionLevel Optimal
Write-Host "ZIP created at: $zipOut"
Write-Host "Done!"
