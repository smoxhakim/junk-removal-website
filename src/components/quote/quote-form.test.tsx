// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QuoteForm } from './quote-form';

// The quote form in a DOM, with fetch stubbed (no network).
// Fictional values: 555-01xx numbers and example.com are reserved for examples.

const services = [
  { slug: 'fixture-hauling', name: 'Fixture hauling' },
  { slug: 'fixture-cleanouts', name: 'Fixture cleanouts' },
];
const phone = { display: '617-555-0199', href: 'tel:+16175550199' };
const fetchMock = vi.fn<typeof fetch>();

const reply = (status: number, body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }));

function setup(props: Partial<React.ComponentProps<typeof QuoteForm>> = {}) {
  const user = userEvent.setup();
  render(
    <>
      <h2 id="heading">Get a free quote</h2>
      <QuoteForm services={services} phone={phone} labelledBy="heading" {...props} />
    </>,
  );
  return user;
}

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Name'), 'Fixture Person');
  await user.type(screen.getByLabelText('Phone'), '617-555-0123');
  await user.type(screen.getByLabelText('ZIP code'), '02139');
  await user.type(screen.getByLabelText(/What needs to go/), 'Old couch');
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  window.history.replaceState(null, '', '/contact');
  window.sessionStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('QuoteForm', () => {
  it('keeps the honeypot out of the tab order and the accessibility tree, with a name browsers do not autofill', () => {
    setup();
    const trap = document.querySelector<HTMLInputElement>('input[name="qf_hp"]');
    expect(trap).not.toBeNull();
    expect(trap?.tabIndex).toBe(-1);
    expect(trap?.getAttribute('autocomplete')).toBe('off');
    const wrapper = trap?.closest('[aria-hidden="true"]');
    expect(wrapper).not.toBeNull();
    expect(wrapper?.hasAttribute('inert')).toBe(true);
    expect(screen.queryByRole('textbox', { name: 'Leave this field empty' })).toBeNull();
  });

  it('is a named form with labelled fields, optional ones marked', () => {
    setup();
    expect(screen.getByRole('form', { name: 'Get a free quote' })).toBeTruthy();
    expect(screen.getByLabelText('Name').getAttribute('aria-required')).toBe('true');
    expect(screen.getByLabelText('Email (optional)')).toBeTruthy();
    expect(screen.getByLabelText('Service (optional)')).toBeTruthy();
    // The honeypot is hidden from assistive technology.
    expect(screen.queryByLabelText('Leave this field empty')?.closest('[aria-hidden="true"]')).toBeTruthy();
  });

  it('empty submit: inline errors on the required fields, focus on the first, nothing sent', async () => {
    const user = setup();
    await user.click(screen.getByRole('button', { name: 'Get my free quote' }));
    const name = screen.getByLabelText('Name');
    await waitFor(() => expect(document.activeElement).toBe(name));
    expect(name.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(name.getAttribute('aria-describedby')!)?.textContent).toBe('Enter your name.');
    expect(screen.getByText('Enter your phone number.')).toBeTruthy();
    expect(screen.getByText('Enter your ZIP code.')).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('invalid ZIP: a fix-it message on the ZIP field', async () => {
    const user = setup();
    await user.type(screen.getByLabelText('Name'), 'Fixture Person');
    await user.type(screen.getByLabelText('Phone'), '617-555-0123');
    await user.type(screen.getByLabelText('ZIP code'), '0213');
    await user.click(screen.getByRole('button', { name: 'Get my free quote' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('ZIP code')));
    expect(screen.getByText('Enter a 5-digit ZIP, like 02139.')).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the loading state, blocks a double submit, then reports success, clears the form and focuses the message', async () => {
    let resolve!: (value: Response) => void;
    fetchMock.mockReturnValueOnce(new Promise<Response>((r) => (resolve = r)));
    const user = setup();
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Get my free quote' }));

    const busy = await screen.findByRole('button', { name: 'Sending…' });
    expect(busy.hasAttribute('disabled')).toBe(true);
    expect(busy.getAttribute('aria-busy')).toBe('true');
    await user.click(busy);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/leads');
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(String(init?.body))).toMatchObject({ name: 'Fixture Person', phone: '617-555-0123', zip: '02139', qf_hp: '' });

    resolve(await reply(201, { ok: true }));
    const status = await screen.findByText('Quote request received');
    await waitFor(() => expect(document.activeElement).toBe(status.closest('[role="status"]')));
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('');
    expect(screen.getByRole('button', { name: 'Get my free quote' }).hasAttribute('disabled')).toBe(false);
  });

  it('server failure: an error alert with the phone number, and the input is kept', async () => {
    fetchMock.mockReturnValueOnce(reply(503, { ok: false, error: 'We could not save your request. Please call us instead.' }));
    const user = setup();
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Get my free quote' }));

    const title = await screen.findByText('We could not send your request');
    await waitFor(() => expect(document.activeElement).toBe(title.closest('[role="status"]')));
    expect(screen.getByText(/Please call us instead/)).toBeTruthy();
    expect(screen.getByRole('link', { name: '617-555-0199' }).getAttribute('href')).toBe('tel:+16175550199');
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Fixture Person');
    expect((screen.getByLabelText(/What needs to go/) as HTMLTextAreaElement).value).toBe('Old couch');
  });

  it('network failure: an error alert, input kept, and no call link without a dialable phone', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const user = setup({ phone: null });
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Get my free quote' }));
    expect(await screen.findByText(/Check your connection/)).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
    expect((screen.getByLabelText('Phone') as HTMLInputElement).value).toBe('617-555-0123');
  });

  it('rate limited: shows the server message', async () => {
    fetchMock.mockReturnValueOnce(reply(429, { ok: false, error: 'Too many quote requests from this connection. Please try again in 3 minutes, or call us.' }));
    const user = setup();
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Get my free quote' }));
    expect(await screen.findByText('Too many requests')).toBeTruthy();
    expect(screen.getByText(/try again in 3 minutes/)).toBeTruthy();
  });

  it('server field errors land on their fields, with focus on the first', async () => {
    fetchMock.mockReturnValueOnce(reply(400, { ok: false, error: 'Check the highlighted fields.', fieldErrors: { zip: 'Enter a 5-digit ZIP, like 02139.' } }));
    const user = setup();
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Get my free quote' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('ZIP code')));
    expect(screen.getByText('Enter a 5-digit ZIP, like 02139.')).toBeTruthy();
  });

  it('a 400 without a field to fix shows the server message and keeps the input', async () => {
    fetchMock.mockReturnValueOnce(
      reply(400, { ok: false, error: 'The form on this page is out of date. Please reload the page and try again, or call us.', fieldErrors: {} }),
    );
    const user = setup();
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Get my free quote' }));
    expect(await screen.findByText(/reload the page/)).toBeTruthy();
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Fixture Person');
  });

  it('keeps the landing page utm values for this tab and sends them from another page, cleaned', async () => {
    window.history.replaceState(null, '', '/?utm_source=fixture&utm_campaign=spring%0Asale');
    setup();
    cleanup();
    window.history.replaceState(null, '', '/contact');
    fetchMock.mockReturnValueOnce(reply(201, { ok: true }));
    const user = setup();
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Get my free quote' }));
    await screen.findByText('Quote request received');
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({ utm_source: 'fixture', utm_campaign: 'spring sale' });
  });

  it('preselects the page service and sends utm values from the landing address', async () => {
    window.history.replaceState(null, '', '/services/fixture-cleanouts?utm_source=fixture&utm_medium=cpc');
    fetchMock.mockReturnValueOnce(reply(201, { ok: true }));
    const user = setup({ defaultService: 'fixture-cleanouts' });
    expect((screen.getByLabelText('Service (optional)') as HTMLSelectElement).value).toBe('fixture-cleanouts');
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Get my free quote' }));
    await screen.findByText('Quote request received');
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({
      service: 'fixture-cleanouts',
      utm_source: 'fixture',
      utm_medium: 'cpc',
    });
  });
});
