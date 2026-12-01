import { ImageResponse } from 'next/og';
import { getBusinessProfile } from '@/lib/business-profile';
import { BUSINESS_NAME_PLACEHOLDER } from '@/lib/site';

// Default Open Graph / Twitter image, drawn at build time from the DESIGN.md
// wordmark treatment (lowercase, heavy, Commonwealth blue, brick full stop) and
// palette on granite. No external assets; the business name comes from the
// cached BusinessProfile (the marked placeholder until the owner supplies it).
export const alt = 'Junk removal in Greater Boston';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const revalidate = 3600;

const COLORS = { granite: '#F3F5F7', blue: '#2356A0', brick: '#A33B27', ink: '#1A2029', slate: '#4B5563' };

export default async function OpenGraphImage() {
  const name = ((await getBusinessProfile())?.name ?? BUSINESS_NAME_PLACEHOLDER).toLowerCase();
  const fontSize = name.length > 28 ? 72 : name.length > 16 ? 104 : 136;
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '0 96px',
          background: COLORS.granite,
          borderLeft: `24px solid ${COLORS.blue}`,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', fontSize, fontWeight: 800, color: COLORS.blue, lineHeight: 1.05 }}>
          {name}
          <span style={{ color: COLORS.brick }}>.</span>
        </div>
        <div style={{ marginTop: 32, fontSize: 44, color: COLORS.ink }}>Junk removal in Greater Boston</div>
        <div style={{ marginTop: 16, fontSize: 32, color: COLORS.slate }}>Free quotes. Residential and commercial.</div>
      </div>
    ),
    size,
  );
}
