// Google Maps links for the business address (contact page). Pure string
// helpers, no database or network: the embed URL is only ever put on the page
// after the visitor clicks "Show map" (src/components/contact/map-embed.tsx).

type MapAddress = { street: string; locality: string };

/** "1 Fixture Way, Boston, MA 02108": what Maps searches for. */
export function mapsQuery(address: MapAddress): string {
  return `${address.street}, ${address.locality}`;
}

/** The embeddable map (an iframe src) for an address. */
export function mapsEmbedUrl(address: MapAddress): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(mapsQuery(address))}&output=embed`;
}

/** A link that opens the address in the visitor's Maps app or Google Maps. */
export function mapsOpenUrl(address: MapAddress): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery(address))}`;
}
