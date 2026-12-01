import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PHOTO_PLACEHOLDER_TEXT } from '@/components/photo-slot';
import { COPY_PLACEHOLDER_TEXT, FACT_PLACEHOLDER_TEXT, type OwnerPhoto } from '@/lib/home-content';
import {
  NO_TRUST_FACTS,
  type BusinessContact,
  type ServiceSummary,
  type TrustFacts as TrustFactsData,
  type Town,
} from '@/lib/site';
import { ClosingCta } from './closing-cta';
import { Crew } from './crew';
import { HERO_HEADING, Hero, heroText } from './hero';
import { HowItWorks, howItWorksSteps } from './how-it-works';
import { QuotePanel } from './quote-panel';
import { ServiceAreaSummary } from './service-area-summary';
import { ServicesOverview } from './services-overview';
import { TrustFacts } from './trust-facts';

// Test fixtures (fictional; 555-01xx and example.com are reserved for examples).
const contact: BusinessContact = {
  name: 'Fixture Hauling',
  phone: { display: '617-555-0199', href: 'tel:+16175550199' },
  email: 'fixture@example.com',
  address: null,
  hours: null,
};
const undialable: BusinessContact = { ...contact, phone: { display: 'ask for Sam', href: null } };
const facts: TrustFactsData = {
  license: 'Fixture license 0000',
  insurance: 'Fixture insurance wording',
  yearsInBusiness: 7,
  guarantees: ['Fixture guarantee A', 'Fixture guarantee B'],
  paymentMethods: ['Fixture card', 'Fixture cash'],
};
const services: ServiceSummary[] = [
  { slug: 'fixture-cleanouts', name: 'Fixture cleanouts', description: 'Fixture description.' },
  { slug: 'fixture-hauling', name: 'Fixture hauling', description: null },
];
const towns: Town[] = [
  { slug: 'fixtureville', name: 'Fixtureville' },
  { slug: 'sampletown', name: 'Sampletown' },
];
const photo: OwnerPhoto = { src: '/photos/fixture.jpg', alt: 'Fixture crew loading a truck' };

const html = (node: React.ReactElement) => renderToStaticMarkup(node);
const text = (markup: string) => markup.replace(/<[^>]+>/g, '');
const placeholders = (markup: string) => markup.match(/data-placeholder=""/g)?.length ?? 0;

describe('Hero', () => {
  it('shows the headline, paragraph, quote and call buttons, photo slot, trust facts and quote panel', () => {
    const hero = html(<Hero contact={contact} facts={facts} photo={null} services={services} />);
    expect(hero).toMatch(new RegExp(`<h1 id="hero-heading">${HERO_HEADING}</h1>`));
    expect(hero).toContain(heroText(true));
    expect(hero).toMatch(/<a[^>]*href="\/contact"[^>]*>Get a free quote<\/a>/);
    expect(text(hero)).toContain('Call 617-555-0199');
    expect(hero).toContain('href="tel:+16175550199"');
    expect(hero).toContain('aspect-[4/3] lg:aspect-[3/2]');
    expect(hero).toContain(PHOTO_PLACEHOLDER_TEXT);
    expect(hero).toContain('Before you book');
    expect(hero).toContain('id="quote-panel-heading"');
  });

  it('sits on the brick texture and is never revealed or animated', () => {
    const hero = html(<Hero contact={contact} facts={facts} photo={null} services={services} />);
    expect(hero).toMatch(/^<section[^>]*aria-labelledby="hero-heading"/);
    expect(hero).toContain('class="brick-pattern"');
    expect(hero).not.toContain('reveal');
  });

  it('puts the quote panel in a fixed column from 1024px only', () => {
    const hero = html(<Hero contact={contact} facts={facts} photo={null} services={services} />);
    expect(hero).toContain('lg:grid-cols-[minmax(0,1fr)_24rem]');
    expect(hero).toMatch(/class="[^"]*\bhidden lg:block\b[^"]*"><section aria-labelledby="quote-panel-heading"/);
  });

  it('without a business profile: no call button, the quote button stays, every fact is a placeholder', () => {
    const hero = html(<Hero contact={null} facts={NO_TRUST_FACTS} photo={null} services={services} />);
    expect(hero).not.toContain('tel:');
    expect(text(hero)).not.toContain('Call ');
    expect(hero).toContain('href="/contact"');
    expect(hero.split(FACT_PLACEHOLDER_TEXT).length - 1).toBe(5);
  });

  it('shows no call button for a number that cannot be dialled', () => {
    expect(html(<Hero contact={undialable} facts={facts} photo={null} services={services} />)).not.toContain('tel:');
  });

  it("loads the owner's hero photo first, with its alt text", () => {
    const hero = html(<Hero contact={contact} facts={facts} photo={photo} services={services} />);
    expect(hero).toMatch(/<img[^>]*alt="Fixture crew loading a truck"/);
    // Preloaded (next/image `preload`): React hoists a <link rel="preload"> for it.
    expect(hero).toMatch(/<link rel="preload" as="image"[^>]*imageSizes="\(min-width: 1024px\) 728px, 100vw"/);
    expect(hero).toContain('sizes="(min-width: 1024px) 728px, 100vw"');
    expect(hero).not.toContain(PHOTO_PLACEHOLDER_TEXT);
  });
});

describe('QuotePanel', () => {
  it('holds the quote form: heading, labelled fields, the service list and one submit button', () => {
    const panel = html(<QuotePanel phone={contact.phone} services={services} />);
    expect(panel).toContain('<h2 id="quote-panel-heading"');
    expect(panel).toMatch(/<form[^>]*aria-labelledby="quote-panel-heading"/);
    for (const name of ['name', 'phone', 'zip', 'service', 'email', 'address', 'description']) {
      expect(panel).toMatch(new RegExp(`<(input|select|textarea)[^>]*name="${name}"`));
    }
    expect(panel.match(/<button[^>]*type="submit"/g)).toHaveLength(1);
    expect(panel).toContain('Get my free quote');
    expect(panel).not.toContain('href="/contact"');
    expect(panel).toContain('shadow-float');
    expect(panel).not.toContain('data-placeholder');
  });

  it('preselects a service only when it is in the list', () => {
    const preselected = html(<QuotePanel phone={null} services={services} defaultService={services[1].slug} />);
    expect(preselected).toMatch(new RegExp(`<option value="${services[1].slug}" selected="">`));
    const unknown = html(<QuotePanel phone={null} services={services} defaultService="not-a-service" />);
    expect(unknown).toMatch(/<option value="" selected="">Not sure yet<\/option>/);
    expect(unknown).not.toMatch(/<option value="[^"]+" selected=""/);
  });

  it('leaves the service list out when no service is active', () => {
    expect(html(<QuotePanel phone={null} services={[]} />)).not.toContain('<select');
  });
});

describe('TrustFacts', () => {
  it("shows the owner's facts as written, with no placeholder", () => {
    const markup = html(<TrustFacts facts={facts} />);
    for (const value of ['Fixture license 0000', 'Fixture insurance wording', '7 years']) {
      expect(markup).toContain(value);
    }
    expect(markup).toContain('<ul><li>Fixture guarantee A</li><li>Fixture guarantee B</li></ul>');
    expect(markup).toContain('<ul><li>Fixture card</li><li>Fixture cash</li></ul>');
    expect(markup).toMatch(/tabular-nums">7 years</);
    expect(placeholders(markup)).toBe(0);
  });

  it('keeps an owner entry that contains a comma as one item', () => {
    const markup = html(<TrustFacts facts={{ ...facts, paymentMethods: ['Cash, check', 'Fixture card'] }} />);
    expect(markup).toContain('<li>Cash, check</li><li>Fixture card</li>');
  });

  it('says "1 year", not "1 years"', () => {
    expect(text(html(<TrustFacts facts={{ ...facts, yearsInBusiness: 1 }} />))).toContain('1 year');
    expect(text(html(<TrustFacts facts={{ ...facts, yearsInBusiness: 1 }} />))).not.toContain('1 years');
  });

  it('marks each missing fact with a placeholder instead of inventing one', () => {
    const markup = html(<TrustFacts facts={NO_TRUST_FACTS} />);
    expect(placeholders(markup)).toBe(5);
    expect(markup).not.toMatch(/licensed|insured\b|\d+ years?/i);
  });

  it('marks only the facts that are missing', () => {
    const markup = html(<TrustFacts facts={{ ...NO_TRUST_FACTS, license: 'Fixture license 0000' }} />);
    expect(placeholders(markup)).toBe(4);
    expect(markup).toContain('Fixture license 0000');
  });
});

describe('HowItWorks', () => {
  it('lists three numbered plain steps with brick numbers, revealed on scroll', () => {
    const markup = html(<HowItWorks canCall />);
    expect(howItWorksSteps(true)).toHaveLength(3);
    expect(markup).toContain('or a phone call');
    expect(markup).toContain('<h2 id="how-it-works-heading">How it works</h2>');
    expect(markup.match(/<li /g)).toHaveLength(3);
    expect(markup).toMatch(/<ol /);
    expect(markup).toContain('text-accent');
    expect(markup).toContain('class="reveal"');
  });
});

describe('phone wording without a dialable phone', () => {
  it('never mentions calling', () => {
    expect(html(<HowItWorks canCall={false} />)).not.toMatch(/phone|call/i);
    // The form asks for the visitor's phone; it never offers a call without a number.
    expect(html(<QuotePanel phone={null} services={services} />)).not.toMatch(/tel:|Call /);
    expect(html(<ClosingCta phone={null} />)).not.toMatch(/phone|call/i);
    expect(heroText(false)).not.toMatch(/phone|call/i);
  });
});

describe('ServicesOverview', () => {
  it('is omitted when no service is active', () => {
    expect(html(<ServicesOverview services={[]} />)).toBe('');
  });

  it('shows each active service as a card with its name and description, not linked when links are off', () => {
    const markup = html(<ServicesOverview services={services} linkToPages={false} />);
    expect(markup).toContain('<h3 class="[overflow-wrap:anywhere]">Fixture cleanouts</h3>');
    expect(markup).toContain('Fixture description.');
    expect(markup.match(/<li>/g)).toHaveLength(2);
    expect(markup).not.toContain('/services');
    expect(markup).toContain('class="reveal"');
  });

  it('links the names and the list of all services by default (service pages are live)', () => {
    const markup = html(<ServicesOverview services={services} />);
    expect(markup).toMatch(/<a[^>]*href="\/services\/fixture-cleanouts"[^>]*>Fixture cleanouts<\/a>/);
    expect(markup).toMatch(/<a[^>]*href="\/services"[^>]*>See all services<\/a>/);
    expect(markup).toContain('<h2 id="services-heading">Services</h2>');
  });

  it('takes its own heading on a service page ("Other services")', () => {
    const markup = html(<ServicesOverview services={services} heading="Other services" headingId="other-services-heading" />);
    expect(markup).toContain('aria-labelledby="other-services-heading"');
    expect(markup).toContain('<h2 id="other-services-heading">Other services</h2>');
  });
});

describe('ServiceAreaSummary', () => {
  it('is omitted when no town is active', () => {
    expect(html(<ServiceAreaSummary towns={[]} />)).toBe('');
  });

  it('names the towns on the brick texture and links to the service-areas page', () => {
    const markup = html(<ServiceAreaSummary towns={towns} />);
    expect(markup).toContain('<h2 id="where-we-work-heading">Where we work</h2>');
    expect(markup).toContain('Fixtureville');
    expect(markup).toContain('Sampletown');
    expect(markup).toMatch(/<a[^>]*href="\/service-areas"[^>]*>See every town we serve<\/a>/);
    expect(markup).toContain('class="brick-pattern"');
    expect(markup).toContain('class="reveal"');
  });
});

describe('Crew', () => {
  it('shows marked placeholders for the introduction and both portraits', () => {
    const markup = html(<Crew crewIntro={null} crewPhotos={[null, null]} />);
    expect(markup).toContain('<h2 id="crew-heading">Who shows up</h2>');
    expect(markup).toContain(COPY_PLACEHOLDER_TEXT);
    expect(markup.match(/aspect-\[4\/5\]/g)).toHaveLength(2);
    expect(placeholders(markup)).toBe(3);
  });

  it("shows the owner's introduction and portraits", () => {
    const markup = html(
      <Crew crewIntro="Fixture introduction." crewPhotos={[photo, { src: '/photos/fixture-2.jpg', alt: 'Fixture crew member' }]} />,
    );
    expect(markup).toContain('<p>Fixture introduction.</p>');
    expect(markup.match(/<img /g)).toHaveLength(2);
    expect(placeholders(markup)).toBe(0);
  });
});

describe('ClosingCta', () => {
  it('offers the quote and the call', () => {
    const markup = html(<ClosingCta phone={contact.phone} />);
    expect(markup).toMatch(/<a[^>]*href="\/contact"[^>]*>Get a free quote<\/a>/);
    expect(text(markup)).toContain('Call 617-555-0199');
    expect(markup).toContain('class="reveal"');
  });

  it('offers only the quote without a dialable phone', () => {
    const markup = html(<ClosingCta phone={null} />);
    expect(markup).toContain('href="/contact"');
    expect(markup).not.toContain('tel:');
  });
});
