import fs from "fs";
import { parsePptxToFabricJSON } from "./src/lib/pptxParser";
import { processTemplateJSON } from "./src/lib/templateProcessor";
import JSZip from "jszip";

async function main() {
  const pptxBuffer = fs.readFileSync("C:/Users/gnare/Downloads/wedinvt/test_pptx/purple.zip");
  const result = await parsePptxToFabricJSON(pptxBuffer.buffer as ArrayBuffer);
  fs.writeFileSync("test_pptx_out.json", JSON.stringify(result, null, 2));
  // @ts-ignore
  console.log("PPTX width:", result.canvasJSON.width, "height:", result.canvasJSON.height);

  const zipBuffer = fs.readFileSync("C:/Users/gnare/Downloads/wedinvt/test_pptx/indian.zip");
  const zip = await JSZip.loadAsync(zipBuffer);
  const templateJsonTxt = await zip.file("template.json")?.async("string");
  if (templateJsonTxt) {
    const json = JSON.parse(templateJsonTxt);
    const proc = await processTemplateJSON(json);
    fs.writeFileSync("test_zip_out.json", JSON.stringify(proc, null, 2));
    console.log("ZIP width:", proc.json.width, "height:", proc.json.height);
  }
}
main().catch(console.error);
