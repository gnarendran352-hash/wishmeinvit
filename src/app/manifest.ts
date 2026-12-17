import type { MetadataRoute } from "next";
import {
  SITE_DESCRIPTION,
  SITE_LOGO_PATH,
  SITE_NAME,
  SITE_THEME_COLOR,
} from "@/lib/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: "WishMe Invites",
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#FFFDF0",
    theme_color: SITE_THEME_COLOR,
    categories: ["wedding", "lifestyle", "design"],
    icons: [
      {
        src: SITE_LOGO_PATH,
        sizes: "any",
        type: "image/png",
      },
      {
        src: "/favicon.png",
        sizes: "any",
        type: "image/png",
      },
    ],
  };
}
