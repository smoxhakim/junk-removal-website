// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PhoneClickTracker } from './phone-click-tracker';

const gtag = vi.fn();
beforeEach(() => {
  gtag.mockReset();
  window.gtag = gtag;
});
afterEach(() => {
  cleanup();
  delete window.gtag;
});

const tel = 'tel:+16175550199';

function page() {
  return render(
    <>
      <header><a href={tel}>header phone</a><a href="/contact">contact</a></header>
      <main>
        <section data-track-location="hero"><a href={tel}>hero phone</a></section>
        <div data-track-location="contact"><a href={tel}>contact phone</a></div>
        <section data-track-location="closing_cta"><a href={tel}><span>closing phone</span></a></section>
        <a href={tel}>loose phone</a>
      </main>
      <footer><a href={tel}>footer phone</a></footer>
      <nav data-track-location="call_bar"><a href={tel}>call bar phone</a></nav>
      <PhoneClickTracker />
    </>,
  );
}

describe('<PhoneClickTracker />', () => {
  it.each([
    ['header phone', 'header'],
    ['hero phone', 'hero'],
    ['contact phone', 'contact'],
    ['closing phone', 'closing_cta'],
    ['loose phone', 'page'],
    ['footer phone', 'footer'],
    ['call bar phone', 'call_bar'],
  ])('reports a click on "%s" once, as %s', async (label, location) => {
    const user = userEvent.setup();
    const view = page();
    await user.click(view.getByText(label));
    expect(gtag).toHaveBeenCalledTimes(1);
    expect(gtag).toHaveBeenCalledWith('event', 'phone_click', { location, page_path: '/' });
  });

  it('ignores links that are not tel: links', async () => {
    const user = userEvent.setup();
    const view = page();
    await user.click(view.getByText('contact'));
    expect(gtag).not.toHaveBeenCalled();
  });

  it('sends nothing else about the visitor or the number', async () => {
    const user = userEvent.setup();
    const view = page();
    await user.click(view.getByText('hero phone'));
    expect(JSON.stringify(gtag.mock.calls)).not.toMatch(/555|tel:|\+1/);
  });

  it('stops listening when it unmounts', async () => {
    const user = userEvent.setup();
    const view = page();
    view.unmount();
    render(<a href={tel}>after</a>);
    await user.click(document.body.querySelector('a')!);
    expect(gtag).not.toHaveBeenCalled();
  });
});
