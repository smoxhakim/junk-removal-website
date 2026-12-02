import { PlaceholderNote } from '@/components/home/placeholder-note';
import { PhoneLink } from '@/components/site/phone-link';
import type { BusinessContact } from '@/lib/site';

/** Shown in place of the details while the profile has none of them. */
export const NO_CONTACT_DETAILS_TEXT = 'Phone, email, address and hours: placeholder, the owner adds them.';

/** True when the profile has at least one block this component shows. */
export function hasContactDetails(contact: BusinessContact | null): boolean {
  return Boolean(contact && (contact.phone || contact.email || contact.address || contact.hours));
}

/**
 * Phone (tel:), email (mailto:), address and hours from the cached
 * BusinessProfile; each block is left out when its data is missing, and a
 * marked placeholder stands in when all four are.
 */
export function ContactDetails({ contact }: { contact: BusinessContact | null }) {
  if (!contact || !hasContactDetails(contact)) {
    return <PlaceholderNote>{NO_CONTACT_DETAILS_TEXT}</PlaceholderNote>;
  }
  return (
    <div data-track-location="contact" className="grid gap-lg sm:grid-cols-2">
      {contact.phone ? (
        <div className="min-w-0">
          <h2 className="text-h3">Phone</h2>
          <p className="mt-xs">
            <PhoneLink phone={contact.phone} />
          </p>
        </div>
      ) : null}
      {contact.email ? (
        <div className="min-w-0">
          <h2 className="text-h3">Email</h2>
          <p className="mt-xs">
            <a href={`mailto:${contact.email}`} className="inline-flex min-h-touch items-center [overflow-wrap:anywhere]">
              {contact.email}
            </a>
          </p>
        </div>
      ) : null}
      {contact.address ? (
        <div className="min-w-0">
          <h2 className="text-h3">Address</h2>
          <address className="mt-xs not-italic [overflow-wrap:anywhere]">
            {contact.address.street}
            <br />
            <span className="tabular-nums">{contact.address.locality}</span>
          </address>
        </div>
      ) : null}
      {contact.hours ? (
        <div className="min-w-0">
          <h2 className="text-h3">Hours</h2>
          <dl className="mt-xs grid grid-cols-[auto_1fr] gap-x-md gap-y-xs tabular-nums">
            {contact.hours.map((group) => (
              <div key={group.days} className="contents">
                <dt className="font-semibold">{group.days}</dt>
                <dd>{group.hours}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </div>
  );
}
