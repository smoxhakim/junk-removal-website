import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mapsEmbedUrl } from '@/lib/maps';

// MapEmbed's state without a DOM: stand-in hooks that keep one value, so the
// component can be called as a plain function (first render, click, second
// render). The markup of each state is covered in map-embed.test.tsx.
const state = vi.hoisted(() => ({ loaded: false, focused: 0 }));
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useState: (initial: boolean) => [state.loaded ?? initial, (next: boolean) => void (state.loaded = next)],
  useRef: () => ({ current: { focus: () => void state.focused++ } }),
  useEffect: (effect: () => void) => effect(),
}));

const { MapEmbed } = await import('./map-embed');

const address = { street: '1 Fixture Way', locality: 'Boston, MA 02108' };
const render = () => MapEmbed({ address, embedSrc: mapsEmbedUrl(address) }) as unknown as {
  props: { loaded: boolean; onShow: () => void; embedSrc: string };
};

beforeEach(() => {
  state.loaded = false;
  state.focused = 0;
});

describe('MapEmbed', () => {
  it('starts without the map, and loads it (and moves focus to it) only when Show map is clicked', () => {
    const first = render();
    expect(first.props.loaded).toBe(false);
    expect(state.focused).toBe(0);

    first.props.onShow();

    const second = render();
    expect(second.props.loaded).toBe(true);
    expect(second.props.embedSrc).toContain('output=embed');
    expect(state.focused).toBe(1);
  });
});
