import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { Analytics } from './analytics';

// next/script adds its tags on the client, so the element tree is what is checked.
const scripts = (id: string | undefined) => {
  const tree = Analytics({ measurementId: id }) as ReactElement<{ children: ReactElement<Record<string, unknown>>[] }> | null;
  return tree ? tree.props.children.map((child) => child.props) : [];
};

describe('<Analytics />', () => {
  it('renders nothing, so loads no script and makes no request, without a valid measurement ID', () => {
    for (const id of [undefined, '', '  ', 'not-an-id', 'UA-1-1']) expect(Analytics({ measurementId: id })).toBeNull();
  });

  it('loads gtag.js and its init after the page is interactive (never blocking rendering)', () => {
    const [loader, init] = scripts('G-TEST1234');
    expect(loader).toMatchObject({ src: 'https://www.googletagmanager.com/gtag/js?id=G-TEST1234', strategy: 'afterInteractive' });
    expect(init).toMatchObject({ id: 'ga4-init', strategy: 'afterInteractive' });
    expect(String(init.children)).toContain("gtag('config',\"G-TEST1234\"");
    expect(String(init.children)).toContain('allow_google_signals:false');
  });
});
