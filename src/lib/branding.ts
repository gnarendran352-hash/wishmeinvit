import type { FabricCanvasJSON, FabricObjectJSON } from "./types";

export const WMI_BRANDING_ID = "wmi_branding";

/**
 * Injects or removes the WishMeInvites branding watermark dynamically.
 * 
 * @param canvasJSON The Fabric.js canvas JSON state
 * @param isPremium Whether the template is premium (premium templates default to NO branding)
 * @param showBranding Explicit override from the template config
 * @returns Modified FabricCanvasJSON
 */
export function injectBrandingLayer(
  canvasJSON: FabricCanvasJSON,
  isPremium?: boolean,
  showBranding?: boolean
): FabricCanvasJSON {
  // Determine if branding should be shown
  let shouldShow = false;
  if (typeof showBranding === "boolean") {
    shouldShow = showBranding;
  } else if (!isPremium) {
    shouldShow = true;
  }

  // Clone objects array to avoid mutating original source if frozen
  const objects = [...(canvasJSON.objects || [])];
  
  // 1. Remove any existing branding to prevent duplicates or orphaned layers
  const filteredObjects = objects.filter((obj) => obj.id !== WMI_BRANDING_ID);

  if (!shouldShow) {
    return { ...canvasJSON, objects: filteredObjects };
  }

  // 2. Calculate positioning (Bottom Center, 25px above bottom)
  let width = 1080;
  let height = 1920;
  
  if ((canvasJSON as any).width) width = (canvasJSON as any).width;
  if ((canvasJSON as any).height) height = (canvasJSON as any).height;
  else if (canvasJSON.backgroundImage && canvasJSON.backgroundImage.width && canvasJSON.backgroundImage.height) {
    width = canvasJSON.backgroundImage.width * (canvasJSON.backgroundImage.scaleX || 1);
    height = canvasJSON.backgroundImage.height * (canvasJSON.backgroundImage.scaleY || 1);
  }

  const fontSize = 35; // slightly smaller so it doesn't take up too much space
  const paddingBottom = 40; 
  
  const yPos = height - paddingBottom;
  const centerX = width / 2;

  const fontProps = {
    type: "text",
    version: "5.3.0",
    fontFamily: "Poppins",
    fontWeight: 600,
    fontSize: fontSize,
    charSpacing: 0,
    originX: "center",
    originY: "bottom",
    top: yPos,
    left: centerX,
    selectable: false,
    evented: false,
    hasControls: false
  };

  const bgRect: FabricObjectJSON = {
    type: "rect",
    version: "5.3.0",
    id: WMI_BRANDING_ID + "_bg",
    originX: "center",
    originY: "bottom",
    top: yPos + 10, // padded a bit below text
    left: centerX,
    width: 380, // wide enough for wishmeinvites.com at size 35
    height: 50, // tall enough for text + padding
    fill: "#ffffff", // White color under the branding
    rx: 25, // Rounded pill shape
    ry: 25,
    selectable: false,
    evented: false,
    hasControls: false,
    opacity: 0.95,
    shadow: {
      color: "rgba(0,0,0,0.15)",
      blur: 10,
      offsetX: 0,
      offsetY: 4
    }
  };

  const brandingText: FabricObjectJSON = {
    ...fontProps,
    id: WMI_BRANDING_ID,
    text: "wishmeinvites.com",
    fill: "#ec4899" // Logo color (Pink)
  };

  filteredObjects.push(bgRect, brandingText);

  return { ...canvasJSON, objects: filteredObjects };
}
