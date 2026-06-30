import { injectBrandingLayer, WMI_BRANDING_ID } from "./src/lib/branding";

const canvasJSON = {
  version: "6.0.0",
  objects: [
    { type: "rect", left: 10, top: 10 }
  ],
  background: "#ffffff"
};

const brandedFree = injectBrandingLayer(canvasJSON as any, false);
console.log("Free Template Should have branding:");
console.log(brandedFree.objects.find(o => o.id === WMI_BRANDING_ID) ? "PASSED" : "FAILED");

const brandedPremium = injectBrandingLayer(canvasJSON as any, true);
console.log("Premium Template Should NOT have branding:");
console.log(!brandedPremium.objects.find(o => o.id === WMI_BRANDING_ID) ? "PASSED" : "FAILED");

const overriddenBranding = injectBrandingLayer(canvasJSON as any, false, false);
console.log("Free Template with branding overridden Should NOT have branding:");
console.log(!overriddenBranding.objects.find(o => o.id === WMI_BRANDING_ID) ? "PASSED" : "FAILED");

const premiumWithBranding = injectBrandingLayer(canvasJSON as any, true, true);
console.log("Premium Template with branding overridden Should have branding:");
console.log(premiumWithBranding.objects.find(o => o.id === WMI_BRANDING_ID) ? "PASSED" : "FAILED");

console.log("Check lock properties on injected group:");
const group = brandedFree.objects.find(o => o.id === WMI_BRANDING_ID);
if (group) {
  console.log("Selectable false?", group.selectable === false ? "PASSED" : "FAILED");
  console.log("Evented false?", group.evented === false ? "PASSED" : "FAILED");
}
