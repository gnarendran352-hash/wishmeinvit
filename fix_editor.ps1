$file = 'C:\Users\gnare\Downloads\wedinvt\src\app\editor\[templateId]\EditorPage.tsx'
$raw = [System.IO.File]::ReadAllText($file, [System.Text.Encoding]::UTF8)

# Find exact cut points
$cutAfter = 'type SidebarTab = "text" | "assets" | "qrcode" | "config" | "upload";'
$cutBefore = 'function SaveOverlay'

$afterIdx  = $raw.IndexOf($cutAfter) + $cutAfter.Length
$beforeIdx = $raw.IndexOf($cutBefore)

Write-Host "Cut after index: $afterIdx"
Write-Host "Cut before index: $beforeIdx"

$importLine = "`n`nimport { ShareCenter } from `"@/components/ShareCenter`";`n`n"

$part1 = $raw.Substring(0, $afterIdx)
$part2 = $raw.Substring($beforeIdx)

$result = $part1 + $importLine + $part2

[System.IO.File]::WriteAllText($file, $result, [System.Text.Encoding]::UTF8)
Write-Host "SUCCESS: file written, new length = $($result.Length)"
