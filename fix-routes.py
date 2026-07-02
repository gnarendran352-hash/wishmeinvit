import os
import re

api_dir = r"C:\Users\gnare\Downloads\wedinvt\src\app\api"

for root, dirs, files in os.walk(api_dir):
    for f in files:
        if f != "route.ts":
            continue
        path = os.path.join(root, f)
        with open(path, "r", encoding="utf-8") as fh:
            content = fh.read()
        original = content
        
        if "params: { params: { id: string } }" in content:
            content = content.replace("{ params }: { params: { id: string } }", "{ params }: { params: Promise<{ id: string }> }")
        
        if "params: { params: { slug: string } }" in content:
            content = content.replace("{ params }: { params: { slug: string } }", "{ params }: { params: Promise<{ slug: string }> }")
        
        # For handler functions that haven't been updated yet, add await params destructuring
        # We look for function signatures with Promise params and a try block without await params
        if "await params" not in content and ("Promise<{ id: string }>" in content or "Promise<{ slug: string }>" in content):
            def add_await_params(m):
                func_def = m.group(1)
                indent = "    "
                if "{ id }" in func_def or "{ slug }" in func_def:
                    return func_def
                return func_def.replace("  try {", "\n    const paramsValue = await params;\n    const { " + ("id" if "id: string" in func_def else "slug") + " } = await params;\n  try {")
            
