import type { MetadataRoute } from "next";
import { GTA_CITIES } from "@/data/gta";
import { GTA_SERVICES } from "@/data/services";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://www.hero-direct.ca";
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/quote`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/gta`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/heroes`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/hero-account`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/homeowner-account`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
  ];

  const serviceRoutes: MetadataRoute.Sitemap = GTA_SERVICES.map((service) => ({
    url: `${baseUrl}/services/${service.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const cityRoutes: MetadataRoute.Sitemap = GTA_CITIES.map((city) => ({
    url: `${baseUrl}/gta/${city.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const cityServiceRoutes: MetadataRoute.Sitemap = GTA_CITIES.flatMap((city) =>
    GTA_SERVICES.map((service) => ({
      url: `${baseUrl}/gta/${city.slug}/${service.slug}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    }))
  );

  return [...staticRoutes, ...serviceRoutes, ...cityRoutes, ...cityServiceRoutes];
}
