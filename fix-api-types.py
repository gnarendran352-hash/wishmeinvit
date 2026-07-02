import re

with open(r"C:\Users\gnare\Downloads\wedinvt\src\lib\api.ts", "r", encoding="utf-8") as f:
    content = f.read()

# Replace all "export async function name(...)" with "export async function name(...): Promise<any>"
content = re.sub(
    r"(export async function [a-zA-Z0-9_]+\([^)]*\))( \{)",
    r"\1: Promise<any>\2",
    content
)

with open(r"C:\Users\gnare\Downloads\wedinvt\src\lib\api.ts", "w", encoding="utf-8") as f:
    f.write(content)

print("Done")
