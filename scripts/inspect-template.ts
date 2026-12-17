import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { createClient } from "@supabase/supabase-js";

interface FabricImageObject {
  type?: string;
  name?: string;
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  scaleX?: number;
  scaleY?: number;
}

interface TemplateCanvas {
  width?: number;
  height?: number;
  objects?: FabricImageObject[];
}

const TEMPLATE_ID = "96c8e4f8-dcf2-4628-96f9-e504e873149f";

async function main(): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local"
    );
  }

  const supabase = createClient(url, anonKey);
  const { data, error } = await supabase
    .from("templates")
    .select("*")
    .eq("id", TEMPLATE_ID)
    .single();

  if (error) throw error;
  if (!data) {
    console.log("No data");
    return;
  }

  console.log("Template URL:", data.template_url);

  const res = await fetch(data.template_url);
  if (!res.ok) {
    throw new Error(`Failed to fetch template JSON: ${res.status}`);
  }

  const json = (await res.json()) as TemplateCanvas;
  console.log("Canvas Size:", json.width, "x", json.height);

  const images = (json.objects ?? [])
    .filter((object) => object.type === "image")
    .map((object) => ({
      name: object.name,
      left: object.left,
      top: object.top,
      w: object.width,
      h: object.height,
      scaleX: object.scaleX,
      scaleY: object.scaleY,
      coveredW: (object.width ?? 0) * (object.scaleX || 1),
      coveredH: (object.height ?? 0) * (object.scaleY || 1),
    }));

  console.log("Objects:", images);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
