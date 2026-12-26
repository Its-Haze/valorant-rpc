import type { MetadataRoute } from "next";
import { guide, links } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: links.site }, { url: `${links.site}${guide}` }];
}
