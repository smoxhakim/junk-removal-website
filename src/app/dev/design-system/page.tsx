import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BrickBackground } from '@/components/brick-background';
import { Container } from '@/components/container';
import { PhotoSlot } from '@/components/photo-slot';
import { Reveal } from '@/components/reveal';
import { Section } from '@/components/section';
import { CallBar } from '@/components/site/call-bar';
import { SiteFooter } from '@/components/site/site-footer';
import { SiteHeader } from '@/components/site/site-header';
import { Wordmark } from '@/components/site/wordmark';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FieldError } from '@/components/ui/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getBusinessProfile } from '@/lib/business-profile';
import { getActiveServices } from '@/lib/navigation';
import { SERVICE_PAGES_LIVE, type BusinessContact, type NavItem } from '@/lib/site';
import { COLOR_TOKENS } from './color-tokens';

// Development-only preview of the design system (DESIGN.md), so components can
// be reviewed before real pages exist. Returns 404 in production and is never
// indexed. Business data comes from the database (the local dev seed), never
// from this file.

export const metadata: Metadata = {
  title: 'Design system (development only)',
  robots: { index: false, follow: false },
};

const LONG_TEXT =
  'Long content check: this sentence keeps going so the component has to wrap across several lines on a 390px phone without overflowing, clipping or pushing its icon out of line.';

export default async function DesignSystemPage() {
  if (process.env.NODE_ENV === 'production') notFound();

  const [contact, services] = await Promise.all([getBusinessProfile(), getActiveServices()]);

  return (
    <>
      <Section className="pb-lg md:pb-lg">
        <Container>
          <h1>Design system</h1>
          <p className="mt-sm max-w-[64ch] text-text-muted">
            Development preview of every component and state from DESIGN.md, in the light and the dark theme. The
            site follows the visitor&apos;s OS setting; these panels force each theme. Not served in production.
          </p>
        </Container>
      </Section>
      <ThemePanel theme="light" contact={contact} services={services} />
      <ThemePanel theme="dark" contact={contact} services={services} />
    </>
  );
}

function ThemePanel({
  theme,
  contact,
  services,
}: {
  theme: 'light' | 'dark';
  contact: BusinessContact | null;
  services: NavItem[];
}) {
  const title = theme === 'light' ? 'Light theme' : 'Dark theme';
  const id = `${theme}-theme`;
  return (
    <section data-theme={theme} aria-labelledby={id} className="border-t border-hairline bg-background text-text">
      <Container className="py-2xl">
        <h2 id={id}>{title}</h2>

        <Group title="Colour tokens">
          <ul className="grid grid-cols-2 gap-md sm:grid-cols-3 lg:grid-cols-6">
            {COLOR_TOKENS.map((name) => (
              <li key={name} className="overflow-hidden rounded-lg border border-hairline bg-surface">
                <div className="h-12 border-b border-hairline" style={{ backgroundColor: `rgb(var(--${name}))` }} />
                <p className="px-sm py-xs text-label font-normal">{name}</p>
              </li>
            ))}
          </ul>
        </Group>

        <Group title="Typography">
          <div className="space-y-md">
            <p className="font-display text-display" style={{ fontStretch: '90%' }}>
              Display: junk removal across Greater Boston
            </p>
            <p className="font-display text-h2">Heading 2: how it works</p>
            <p className="font-display text-h3">Heading 3: what goes and what stays</p>
            <p className="max-w-[64ch]">Body: Source Sans 3 at 17px. {LONG_TEXT}</p>
            <p className="text-label">Label: Source Sans 3 650</p>
            <p className="text-button">Button: Source Sans 3 650</p>
            <p className="tabular-nums">Figures (tabular): 0123456789 · 10:30 AM · 02139</p>
          </div>
        </Group>

        <Group title="Wordmark">
          <div className="flex flex-col items-start gap-sm">
            <Wordmark name={contact?.name ?? null} />
            <Wordmark name={null} />
            <div className="max-w-[300px] rounded-lg border border-dashed border-border p-sm">
              <Wordmark name="Long name check wraps at spaces on a narrow phone" />
            </div>
          </div>
        </Group>

        <Group title="Buttons">
          <div className="flex flex-wrap items-center gap-md">
            <Button>Get my free quote</Button>
            <Button variant="secondary">Call</Button>
            <Button variant="link">See what we take</Button>
            <Button loading>Sending…</Button>
            <Button disabled>Primary disabled</Button>
            <Button variant="secondary" disabled>
              Secondary disabled
            </Button>
          </div>
          <div className="mt-md max-w-[320px]">
            <Button className="w-full">Full width: get a free quote for the whole basement</Button>
          </div>
        </Group>

        <Group title="Form fields">
          <div className="grid max-w-[480px] gap-md">
            <div className="grid gap-xs">
              <Label htmlFor={`${theme}-name`}>Your name</Label>
              <Input id={`${theme}-name`} autoComplete="off" />
            </div>
            <div className="grid gap-xs">
              <Label htmlFor={`${theme}-zip`}>ZIP code</Label>
              <Input
                id={`${theme}-zip`}
                inputMode="numeric"
                defaultValue="0214"
                aria-invalid="true"
                aria-describedby={`${theme}-zip-error`}
                className="tabular-nums"
              />
              <FieldError id={`${theme}-zip-error`}>Enter a 5-digit ZIP, like 02139.</FieldError>
            </div>
            <div className="grid gap-xs">
              <Label htmlFor={`${theme}-disabled`}>Disabled field</Label>
              <Input id={`${theme}-disabled`} disabled defaultValue="Not editable" />
            </div>
            <div className="grid gap-xs">
              <Label htmlFor={`${theme}-what`}>What needs to go?</Label>
              <Textarea id={`${theme}-what`} placeholder="An old couch, a mattress and some boxes in the basement" />
            </div>
          </div>
        </Group>

        <Group title="Alerts">
          <div className="grid gap-md md:grid-cols-2">
            <Alert variant="success" title="Quote request received" role="none">
              Shown only after the request is stored.
            </Alert>
            <Alert variant="error" title="We couldn't send that" role="none">
              Your details are still here. Try again, or call us instead.
            </Alert>
            <Alert variant="warning" title="Check your ZIP code" role="none">
              We may not cover that ZIP yet.
            </Alert>
            <Alert variant="info" title="Photo upload is coming" role="none">
              {LONG_TEXT}
            </Alert>
          </div>
        </Group>

        <Group title="Tags and badges">
          <div className="flex flex-wrap gap-sm">
            <Badge variant="info">new</Badge>
            <Badge variant="warning">contacted</Badge>
            <Badge variant="neutral">quoted</Badge>
            <Badge variant="success">booked</Badge>
            <Badge variant="error">lost</Badge>
            <Badge variant="outline">Town chip</Badge>
            <Badge variant="placeholder">licensed &amp; insured: owner confirms</Badge>
          </div>
        </Group>

        <Group title="Cards and panels">
          <div className="grid gap-md md:grid-cols-2">
            <Card>
              <h4 className="font-display text-h3">Panel</h4>
              <p className="mt-xs">White surface, hairline border, 10px corners.</p>
            </Card>
            <Card floating>
              <h4 className="font-display text-h3">Floating panel</h4>
              <p className="mt-xs">The one soft shadow, for the quote form.</p>
            </Card>
          </div>
        </Group>

        <Group title="Photo slots">
          <div className="grid gap-md sm:grid-cols-2 lg:grid-cols-4">
            <PhotoSlot ratio="hero" hint="hero · 4:3 phone, 3:2 desktop" />
            <PhotoSlot ratio="3:2" hint="3:2" />
            <PhotoSlot ratio="4:3" hint="4:3" />
            <PhotoSlot ratio="4:5" hint="crew portrait · 4:5" />
          </div>
          <Card className="mt-md p-md">
            <div className="grid grid-cols-2 gap-sm">
              <PhotoSlot ratio="4:3" label="Before" />
              <PhotoSlot ratio="4:3" label="After" />
            </div>
            <div className="mt-sm">
              <Badge variant="placeholder">town · job type</Badge>
            </div>
          </Card>
        </Group>

        <Group title="Brick background">
          <BrickBackground className="rounded-lg border border-hairline px-md py-xl md:px-xl">
            <div className="grid gap-xl lg:grid-cols-[1.2fr_0.8fr]">
              <div>
                <p className="font-display text-h2">Text sits directly on the bricks</p>
                <p className="mt-sm max-w-[44ch]">
                  Uniform, edge to edge, subtle strength. The photo slot is a solid panel on top.{' '}
                  <a href="#main-content">A blue link on the texture</a>.
                </p>
                <div className="mt-lg flex flex-wrap gap-md">
                  <Button>Get a free quote</Button>
                  <Button variant="secondary">Call</Button>
                </div>
              </div>
              <PhotoSlot ratio="3:2" hint="solid panel over the texture" />
            </div>
          </BrickBackground>
        </Group>

        <Group title="Scroll reveal">
          <div className="grid gap-md md:grid-cols-3">
            {['First', 'Second', 'Third'].map((label) => (
              <Reveal key={label}>
                <Card>
                  <p className="font-display text-h3">{label} block</p>
                  <p className="mt-xs">Fades in and rises 16px as it enters; still under reduced motion.</p>
                </Card>
              </Reveal>
            ))}
          </div>
        </Group>

        <Group title="Site chrome with the database profile">
          {contact ? null : (
            <p className="mb-sm text-text-muted">No BusinessProfile row in this database, so this matches the next one.</p>
          )}
          {services.length === 0 ? (
            <p className="mb-sm text-text-muted">
              {SERVICE_PAGES_LIVE
                ? 'No active Service rows, so the Services menu is hidden.'
                : 'The Services menu is hidden until service pages ship (SERVICE_PAGES_LIVE is false in src/lib/site.ts).'}
            </p>
          ) : null}
          <ChromePreview contact={contact} services={services} />
        </Group>

        <Group title="Site chrome without a profile (empty state)">
          <ChromePreview contact={null} services={[]} />
        </Group>
      </Container>
    </section>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-2xl">
      <h3 className="mb-md">{title}</h3>
      {children}
    </div>
  );
}

function ChromePreview({ contact, services }: { contact: BusinessContact | null; services: NavItem[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-hairline">
      <SiteHeader contact={contact} services={services} />
      <div className="px-md py-xl text-text-muted">Page content</div>
      <SiteFooter contact={contact} services={services} />
      <CallBar contact={contact} className="static lg:block" />
    </div>
  );
}
