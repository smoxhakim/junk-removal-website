import { getIsDemoProfile } from '@/lib/business-profile';
import { isIndexingAllowed } from '@/lib/seo';

let warned = false;

/**
 * Whether search engines may index this deployment: SEO_ALLOW_INDEXING=true
 * AND the stored BusinessProfile no longer holds demo data (a 555-01xx phone,
 * an example.com email or the placeholder address). Demo data must never reach
 * a search index, so the switch alone is not enough: the layout's robots tag,
 * robots.txt and the sitemap all read this.
 */
export async function isSiteIndexable(env: Record<string, string | undefined> = process.env): Promise<boolean> {
  if (!isIndexingAllowed(env)) return false;
  if (!(await getIsDemoProfile())) return true;
  if (!warned) {
    warned = true;
    console.warn(
      '[seo] SEO_ALLOW_INDEXING is true, but the stored BusinessProfile still holds demo data (a 555-01xx phone, an ' +
        'example.com email or the placeholder address): every page stays noindex and robots.txt disallows everything. ' +
        'Load the real content (README "Loading content") and redeploy.',
    );
  }
  return false;
}
