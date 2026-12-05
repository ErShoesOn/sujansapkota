import type { MetadataRoute } from "next";
import { getAllArticles } from "@/lib/content";
import { services } from "@/lib/services";
import { site } from "@/lib/site";

const staticPages: Array<{
  path: string;
  priority: number;
  changeFrequency?: MetadataRoute.Sitemap[number]["changeFrequency"];
}> = [
  { path: "/", priority: 1 },
  { path: "/about", priority: 0.8 },
  { path: "/services", priority: 0.8 },
  { path: "/tenders", priority: 0.8, changeFrequency: "daily" as const },
  { path: "/blog", priority: 0.8 },
  { path: "/resources", priority: 0.7 },
  { path: "/tools", priority: 0.7 },
  { path: "/tools/average-bid-calculator", priority: 0.7 },
  { path: "/tools/bid-submission-document", priority: 0.7 },
  { path: "/contact", priority: 0.9 },
  { path: "/privacy", priority: 0.3 },
  { path: "/disclaimer", priority: 0.3 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = site.url.replace(/\/$/, "");
  const toUrl = (path: string) => `${base}${path === "/" ? "" : path}`;

  const pages = staticPages.map(({ path, priority, changeFrequency }) => ({
    url: toUrl(path),
    changeFrequency: changeFrequency ?? ("monthly" as const),
    priority,
  }));

  const servicePages = services.map((service) => ({
    url: toUrl(`/services/${service.slug}`),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const articles = getAllArticles().map((article) => ({
    url: toUrl(`/blog/${article.slug}`),
    lastModified: article.updatedAt || article.publishedAt,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...pages, ...servicePages, ...articles];
}
