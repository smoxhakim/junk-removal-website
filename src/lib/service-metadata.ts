import type { Metadata } from 'next';
import { clipDescription, pageMetadata, SITE_NAME } from '@/lib/seo';
import type { ServicePage } from '@/lib/site';

/**
 * Metadata of /services/<slug>: the owner's metaTitle / metaDescription when
 * set, otherwise built from the service name and its short description.
 */
export function serviceMetadata(service: Pick<ServicePage, 'slug' | 'name' | 'shortDescription' | 'metaTitle' | 'metaDescription'>): Metadata {
  const description = clipDescription(
    service.metaDescription ??
      (service.shortDescription
        ? `${service.name}: ${service.shortDescription}`
        : `${service.name} from ${SITE_NAME}. Get a free quote.`),
  );
  return pageMetadata({
    title: service.name,
    absoluteTitle: service.metaTitle ?? undefined,
    description,
    path: `/services/${service.slug}`,
  });
}
