import type { MetadataRoute } from "next"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/admin/", "/api", "/api/"],
      },
    ],
    sitemap: "https://fleurs-gourmandes54.fr/sitemap.xml",
    host: "https://fleurs-gourmandes54.fr",
  }
}
