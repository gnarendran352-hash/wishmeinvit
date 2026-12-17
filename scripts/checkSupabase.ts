import { createClient } from "@supabase/supabase-js";
import fs from "fs";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://uynfxxuogjytlyhxtkzm.supabase.co";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "YOUR_KEY";

const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
  const { data, error } = await supabase
    .from("templates")
    .select("*")
    .eq("id", "bed94fc3-e963-42e3-84c1-fc9ee4aa8d35")
    .single();

  if (error) {
    console.error("Error:", error.message);
  } else {
    fs.writeFileSync("temp_template.json", JSON.stringify(data, null, 2));
    console.log("Saved to temp_template.json");
  }
  process.exit(0);
}
check();
