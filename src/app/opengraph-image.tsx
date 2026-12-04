import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { BRAND_NAME } from '@/lib/site';

// Default Open Graph / Twitter image, drawn at build time: the outlined lockup
// from public/brand (mark + wordmark, so no font loads) and DESIGN.md palette
// on granite. Static brand art: it does not read the database.
export const alt = `${BRAND_NAME}: junk removal in Greater Boston`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const revalidate = 3600;

const COLORS = { granite: '#F3F5F7', blue: '#2356A0', ink: '#1A2029', slate: '#4B5563' };

export default async function OpenGraphImage() {
  const lockup = await readFile(path.join(process.cwd(), 'public', 'brand', 'lockup-light.svg'));
  const src = `data:image/svg+xml;base64,${lockup.toString('base64')}`;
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
        {/* eslint-disable-next-line @next/next/no-img-element -- next/og renders plain elements */}
        <img src={src} width={800} height={201} alt="" />
        <div style={{ marginTop: 40, fontSize: 44, color: COLORS.ink }}>Junk removal in Greater Boston</div>
        <div style={{ marginTop: 16, fontSize: 32, color: COLORS.slate }}>Free quotes. Residential and commercial.</div>
      </div>
    ),
    size,
  );
}
