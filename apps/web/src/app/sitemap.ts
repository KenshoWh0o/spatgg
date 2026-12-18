import type { MetadataRoute } from 'next';
import { siteUrl, sitemapEntries } from '@/lib/site';

/** /sitemap.xml : pages en français et en anglais, liste dans src/lib/site.ts (sitemapEntries). */
export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries(siteUrl());
}
