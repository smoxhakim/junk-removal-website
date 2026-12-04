import type { Metadata } from 'next';
import { BRAND_NAME } from '@/lib/site';

// Site-wide SEO settings, read from the environment (server only). Pages build
// their metadata with pageMetadata(); the layout applies the indexing switch.

/** Shown after every page title ("Services | Junk Fleet") and as the Open Graph site name. */
export const SITE_NAME = BRAND_NAME;

export const DEFAULT_DESCRIPTION = 'Fast, reliable residential & commercial junk removal across Greater Boston.';

const LOCAL_SITE_URL = 'http://localhost:3000';

/**
 * The public origin of the site, from SITE_URL (e.g. "https://www.example.com"),
 * without a trailing slash or path. Used for metadataBase, canonical URLs, the
 * sitemap and JSON-LD. Falls back to http://localhost:3000 when unset or unusable.
 */
export function getSiteUrl(env: Record<string, string | undefined> = process.env): string {
  const raw = env.SITE_URL?.trim();
  if (!raw) return LOCAL_SITE_URL;
  try {
    const url = new URL(raw);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.origin;
  } catch {
    // fall through
  }
  console.warn(`[seo] SITE_URL "${raw}" is not an http(s) URL: using ${LOCAL_SITE_URL}`);
  return LOCAL_SITE_URL;
}

/**
 * Whether search engines may index the site. Off unless SEO_ALLOW_INDEXING is
 * exactly "true": the site holds placeholder business data until the owner
 * supplies real content, so local runs, preview deployments and production
 * before launch all stay out of search results.
 */
export function isIndexingAllowed(env: Record<string, string | undefined> = process.env): boolean {
  return env.SEO_ALLOW_INDEXING === 'true';
}

/** The robots meta tag for every page: noindex unless indexing is explicitly allowed. */
export function robotsMetadata(allowed = isIndexingAllowed()): NonNullable<Metadata['robots']> {
  return allowed ? { index: true, follow: true } : { index: false, follow: false };
}

/** An absolute URL on the site for a path such as "/services" (the home page is "/": `https://host/`). */
export function absoluteUrl(path: string, siteUrl = getSiteUrl()): string {
  return `${siteUrl}${path}`;
}

/** Longest description search engines show in full, roughly. */
const DESCRIPTION_LIMIT = 160;

/** Collapses whitespace and cuts at a word boundary with an ellipsis when over the limit. */
export function clipDescription(text: string, limit = DESCRIPTION_LIMIT): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > limit / 2 ? cut.slice(0, space) : cut).replace(/[\s.,;:–-]+$/, '')}…`;
}

const SHARE_IMAGE = { width: 1200, height: 630, alt: 'Junk removal in Greater Boston' };

type PageMetadataInput = {
  /** Page title without the site name, which the layout's title template adds. */
  title: string;
  /** Used as-is (no template): an owner-written metaTitle. */
  absoluteTitle?: string;
  description: string;
  /** Path of the page, e.g. "/services/clean-outs"; canonical and og:url resolve against metadataBase. */
  path: string;
};

/** Title, description, canonical URL, Open Graph and Twitter card of one public page. */
export function pageMetadata({ title, absoluteTitle, description, path }: PageMetadataInput): Metadata {
  // One absolute URL for the canonical link and og:url, so the two never differ.
  const url = absoluteUrl(path);
  const fullTitle = absoluteTitle ?? `${title} | ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: absoluteTitle } : title,
    description,
    alternates: { canonical: url },
    // A page's own openGraph / twitter replace the root layout's, and with them
    // the image files next to it, so the images are named here (src/app/opengraph-image.tsx, twitter-image.tsx).
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: 'en_US',
      title: fullTitle,
      description,
      url,
      images: [{ url: '/opengraph-image', ...SHARE_IMAGE }],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [{ url: '/twitter-image', ...SHARE_IMAGE }],
    },
  };
}
