import Script from 'next/script';
import { parseMeasurementId } from '@/lib/analytics';

/**
 * Loads GA4 after the page is interactive (next/script "afterInteractive":
 * never blocks rendering). With no valid measurement ID it renders nothing, so
 * no script is added and no request is made. Google signals and ad
 * personalisation are switched off; events are sent from src/lib/analytics.ts.
 */
export function Analytics({ measurementId }: { measurementId: string | undefined }) {
  const id = parseMeasurementId(measurementId);
  if (!id) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config',${JSON.stringify(id)},{allow_google_signals:false,allow_ad_personalization_signals:false});`}
      </Script>
    </>
  );
}
