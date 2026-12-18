import type { MetadataRoute } from 'next';
import { INDEXABLE, robotsFile, siteUrl } from '@/lib/site';

/** /robots.txt : règles dans src/lib/site.ts (robotsFile). */
export default function robots(): MetadataRoute.Robots {
  return robotsFile(INDEXABLE, siteUrl());
}
