import OpenGraphImage from './opengraph-image';

// The same card as the Open Graph image, so twitter:image is set too. Segment
// options must be literals in each file (Next cannot read re-exported ones).
export const alt = 'Junk removal in Greater Boston';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const revalidate = 3600;

export default OpenGraphImage;
