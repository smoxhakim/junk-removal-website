import type { Metadata } from 'next';
import { Analytics } from '@/components/analytics';
import { PhoneClickTracker } from '@/components/phone-click-tracker';
import { CallBar } from '@/components/site/call-bar';
import { SiteFooter } from '@/components/site/site-footer';
import { SiteHeader } from '@/components/site/site-header';
import { getBusinessProfile } from '@/lib/business-profile';
import { isSiteIndexable } from '@/lib/indexing';
import { getActiveServices } from '@/lib/navigation';
import { DEFAULT_DESCRIPTION, getSiteUrl, robotsMetadata, SITE_NAME } from '@/lib/seo';
import { cn } from '@/lib/utils';
import { bodyFont, displayFont } from './fonts';
import './globals.css';

// GA4 is loaded by <Analytics /> below; the experiment-assignment provider arrives in Phase 6.

// Site-wide defaults. Pages add their own title, description and canonical with
// pageMetadata() (src/lib/seo.ts). Every page sends noindex until
// SEO_ALLOW_INDEXING=true is set and the stored profile holds no demo data
// (README "Deploy checks"). The default Open Graph image is
// src/app/opengraph-image.tsx.
export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(getSiteUrl()),
    title: { default: `${SITE_NAME} | Greater Boston`, template: `%s | ${SITE_NAME}` },
    description: DEFAULT_DESCRIPTION,
    robots: robotsMetadata(await isSiteIndexable()),
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_US' },
    twitter: { card: 'summary_large_image' },
  };
}
// Business details and services are read from the database at build time and
// refreshed hourly (ISR), so public pages stay static. Do not call request-time
// APIs (cookies, headers, searchParams) here: every route would turn dynamic
// (scripts/check-static-routes.mjs fails CI if that happens).
export const revalidate = 3600;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [contact, services] = await Promise.all([getBusinessProfile(), getActiveServices()]);

  return (
    // max-lg:scroll-pb-20 keeps keyboard-focused elements clear of the sticky call bar (WCAG 2.4.11).
    <html lang="en" className={cn(displayFont.variable, bodyFont.variable, 'max-lg:scroll-pb-20')}>
      {/* Full-height column: on short pages the footer and the mobile call bar still reach the bottom of the screen. */}
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-md focus:top-md focus:z-50 focus:inline-flex focus:min-h-touch focus:items-center focus:rounded-md focus:bg-surface focus:px-md focus:shadow-float"
        >
          Skip to main content
        </a>
        <SiteHeader contact={contact} services={services} />
        <main id="main-content" tabIndex={-1} className="flex-1">
          {children}
        </main>
        <SiteFooter contact={contact} services={services} />
        <CallBar contact={contact} />
        <PhoneClickTracker />
        {/* NEXT_PUBLIC_ values are fixed into the build; no ID, no script. */}
        <Analytics measurementId={process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID} />
      </body>
    </html>
  );
}
