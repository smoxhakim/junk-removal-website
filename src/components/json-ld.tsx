import { serializeJsonLd } from '@/lib/local-business-jsonld';

/** A JSON-LD script element; the data is serialised safely (see serializeJsonLd). */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
