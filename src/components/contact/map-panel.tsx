import { mapsEmbedUrl, mapsOpenUrl } from '@/lib/maps';
import type { BusinessContact } from '@/lib/site';
import { MapEmbed } from './map-embed';

/**
 * "Map" for the business address: the static panel with a Show map button
 * (nothing is requested from Google until it is clicked) and an Open in Maps
 * link. The page renders it only when the profile has a full address.
 */
export function MapPanel({ address }: { address: NonNullable<BusinessContact['address']> }) {
  return (
    <div>
      <h2 id="map-heading" className="text-h3">
        Map
      </h2>
      <div className="mt-sm">
        <MapEmbed address={address} embedSrc={mapsEmbedUrl(address)} />
      </div>
      <p className="mt-xs">
        <a href={mapsOpenUrl(address)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-touch items-center">
          Open in Maps<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </p>
    </div>
  );
}
