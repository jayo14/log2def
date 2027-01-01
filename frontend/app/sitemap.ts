import type { MetadataRoute } from 'next';
import { PAGES, absoluteUrl } from '@/lib/site';

// Indexable pages only. Update a page's modified date in lib/site.ts when its content changes.
export default function sitemap(): MetadataRoute.Sitemap {
  return Object.values(PAGES).map((page) => ({
    url: absoluteUrl(page.path),
    lastModified: page.modified,
  }));
}
