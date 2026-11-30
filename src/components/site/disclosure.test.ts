import { describe, expect, it, vi } from 'vitest';
import { bindDisclosureDismiss, type Disclosure } from './disclosure';

// A minimal stand-in for <details>: events dispatched on it count as "inside".
class FakeDisclosure extends EventTarget implements Disclosure {
  focusSummary = vi.fn();
  inside = new Set<unknown>();
  constructor(public open: boolean) {
    super();
  }
  contains(node: Node | null) {
    return node === (this as unknown) || this.inside.has(node);
  }
  querySelector() {
    return { focus: this.focusSummary };
  }
}

function setup(open = true) {
  const doc = new EventTarget();
  const menu = new FakeDisclosure(open);
  const cleanup = bindDisclosureDismiss(menu, doc);
  return { doc, menu, cleanup };
}

const keydown = (key: string) => Object.assign(new Event('keydown', { cancelable: true }), { key });

/** An event whose target is `target`, as if it bubbled up from that element. */
function from<T extends Event>(event: T, target: unknown): T {
  Object.defineProperty(event, 'target', { value: target });
  return event;
}

describe('bindDisclosureDismiss', () => {
  it('closes on Escape inside the menu and returns focus to the summary', () => {
    const { menu } = setup();
    menu.dispatchEvent(keydown('Escape'));
    expect(menu.open).toBe(false);
    expect(menu.focusSummary).toHaveBeenCalled();
  });

  it('ignores Escape elsewhere on the page, other keys, and Escape already handled', () => {
    const { doc, menu } = setup();
    doc.dispatchEvent(keydown('Escape'));
    menu.dispatchEvent(keydown('Enter'));
    const handled = keydown('Escape');
    handled.preventDefault();
    menu.dispatchEvent(handled);
    expect(menu.open).toBe(true);
    expect(menu.focusSummary).not.toHaveBeenCalled();
  });

  it('closes when focus leaves the menu, not when it moves inside it', () => {
    const { menu } = setup();
    const link = {};
    menu.inside.add(link);
    menu.dispatchEvent(Object.assign(new Event('focusout'), { relatedTarget: link }));
    expect(menu.open).toBe(true);
    menu.dispatchEvent(Object.assign(new Event('focusout'), { relatedTarget: {} }));
    expect(menu.open).toBe(false);
  });

  it('stays open when focus goes nowhere (Safari blurs on mousedown before a link click)', () => {
    const { menu } = setup();
    menu.dispatchEvent(Object.assign(new Event('focusout'), { relatedTarget: null }));
    expect(menu.open).toBe(true);
  });

  it('closes when a link inside is clicked (also a link to the current page)', () => {
    const { menu } = setup();
    menu.dispatchEvent(from(new Event('click'), { closest: () => null })); // e.g. the summary
    expect(menu.open).toBe(true);
    menu.dispatchEvent(from(new Event('click'), { closest: (selector: string) => (selector === 'a' ? {} : null) }));
    expect(menu.open).toBe(false);
  });

  it('closes on a press outside, not inside', () => {
    const { doc, menu } = setup();
    const insideNode = {};
    menu.inside.add(insideNode);
    doc.dispatchEvent(from(new Event('pointerdown'), insideNode));
    expect(menu.open).toBe(true);
    doc.dispatchEvent(from(new Event('pointerdown'), {}));
    expect(menu.open).toBe(false);
  });

  it('stops listening after cleanup', () => {
    const { doc, menu, cleanup } = setup();
    cleanup();
    menu.dispatchEvent(keydown('Escape'));
    doc.dispatchEvent(from(new Event('pointerdown'), {}));
    expect(menu.open).toBe(true);
  });
});
