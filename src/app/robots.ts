import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: ["*", "Googlebot", "Google-Extended"],
        allow: "/",
        disallow: ["/admin", "/api/admin/"],
      },
    ],
    sitemap: "https://www.hero-direct.ca/sitemap.xml",
  };
}
