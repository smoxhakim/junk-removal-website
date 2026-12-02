'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useForm, type FieldPath, type Resolver } from 'react-hook-form';
import { trackLead } from '@/lib/analytics';
import { PhoneLink } from '@/components/site/phone-link';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field-error';
import { fieldClasses, Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { BusinessContact } from '@/lib/site';
import { cn } from '@/lib/utils';
import { cleanUtm, LEAD_FORM_FIELDS, LEAD_LIMITS, UTM_KEYS, type LeadFormField } from '@/lib/validations/lead-shared';
import type { LeadFormValues, LeadInput } from '@/lib/validations/lead';

// The quote request form (DESIGN.md "Inputs", "Alerts", "Primary button"):
// validated in the browser with the same Zod schema POST /api/leads uses.
// Rendered on the server like any component (no layout shift when it
// hydrates); its JavaScript loads only on pages that show it.

export type QuoteFormService = { slug: string; name: string };

type QuoteFormProps = {
  services: readonly QuoteFormService[];
  /** Preselected service slug (a service page's own service). */
  defaultService?: string;
  phone: BusinessContact['phone'];
  /** id of the panel heading that names the form. */
  labelledBy: string;
};

type Result =
  | { kind: 'success' }
  | { kind: 'error'; title: string; message: string; offerCall: boolean };

const UTM_STORAGE_KEY = 'lead-utm';

/** utm_* values from the address bar, or (after moving to another page) from this tab's first landing. */
function readUtm(): Partial<Record<(typeof UTM_KEYS)[number], string>> {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = Object.fromEntries(
      UTM_KEYS.flatMap((key) => {
        const value = cleanUtm(params.get(key));
        return value ? [[key, value]] : [];
      }),
    );
    if (Object.keys(fromUrl).length > 0) return fromUrl;
    const stored = JSON.parse(window.sessionStorage.getItem(UTM_STORAGE_KEY) ?? '{}') as Record<string, unknown>;
    return Object.fromEntries(
      UTM_KEYS.flatMap((key) => {
        const value = cleanUtm(stored[key]);
        return value ? [[key, value]] : [];
      }),
    );
  } catch {
    return {};
  }
}

/**
 * The shared Zod schema and its resolver (about 50 KB gzipped) load in their
 * own chunk the first time the visitor touches the form, so they are not part
 * of the page's initial JavaScript. Validation itself is unchanged: the same
 * schema, and the server validates again.
 */
const loadValidation = () => Promise.all([import('@hookform/resolvers/zod'), import('@/lib/validations/lead')]);

/** Starts the download when the visitor focuses or points at the form, so submitting never waits for it. */
const preloadValidation = () => void loadValidation();

const lazyResolver: Resolver<LeadFormValues, unknown, LeadInput> = async (values, context, options) => {
  const [{ zodResolver }, { leadSchema }] = await loadValidation();
  return zodResolver(leadSchema)(values, context, options) as ReturnType<Resolver<LeadFormValues, unknown, LeadInput>>;
};

const EMPTY: LeadFormValues = {
  name: '',
  phone: '',
  zip: '',
  service: '',
  email: '',
  address: '',
  description: '',
  qf_hp: '',
};

export function QuoteForm({ services, defaultService, phone, labelledBy }: QuoteFormProps) {
  const uid = useId();
  const id = (field: string) => `${uid}-${field}`;
  const resultRef = useRef<HTMLDivElement>(null);
  const sending = useRef(false);
  const [result, setResult] = useState<Result | null>(null);
  const preselected = services.some((service) => service.slug === defaultService) ? defaultService : '';
  const defaults: LeadFormValues = { ...EMPTY, service: preselected };

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<LeadFormValues, unknown, LeadInput>({
    resolver: lazyResolver,
    defaultValues: defaults,
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    shouldFocusError: true,
  });

  // Keep the landing page's campaign values for this tab, so a visitor who
  // lands on one page and asks for a quote on another is still attributed.
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (UTM_KEYS.some((key) => params.get(key))) {
        window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(readUtm()));
      }
    } catch {
      // storage unavailable: attribution falls back to the current address
    }
  }, []);

  useEffect(() => {
    if (result) resultRef.current?.focus();
  }, [result]);

  const canCall = Boolean(phone?.href);

  const send = async (values: LeadInput) => {
    setResult(null);
    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, qf_hp: values.qf_hp ?? '', ...readUtm() }),
      });
      const body = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; fieldErrors?: Partial<Record<LeadFormField, string>> }
        | null;

      if (response.ok && body?.ok) {
        // A filled honeypot is answered like a success by the server: no lead event for a bot.
        if (!values.qf_hp) trackLead(values.service || undefined);
        reset(defaults);
        setResult({ kind: 'success' });
        return;
      }
      const fieldErrors = body?.fieldErrors ?? {};
      const invalid = LEAD_FORM_FIELDS.filter((field) => fieldErrors[field]);
      if (response.status === 400 && invalid.length > 0) {
        for (const field of invalid) setError(field, { type: 'server', message: fieldErrors[field] });
        setFocus(invalid[0] as FieldPath<LeadFormValues>);
        return;
      }
      setResult({
        kind: 'error',
        title: response.status === 429 ? 'Too many requests' : 'We could not send your request',
        message: body?.error ?? 'Something went wrong on our side. Your details are still in the form; please try again in a few minutes.',
        offerCall: canCall,
      });
    } catch {
      setResult({
        kind: 'error',
        title: 'We could not send your request',
        message: 'Check your connection and try again. Your details are still in the form.',
        offerCall: canCall,
      });
    }
  };

  // The button is disabled while sending; this also stops a second submit
  // (e.g. a fast double Enter) before React re-renders.
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (sending.current) {
      event.preventDefault();
      return;
    }
    sending.current = true;
    // Resolves after validation fails or after the request has settled.
    void handleSubmit(send)(event).finally(() => {
      sending.current = false;
    });
  };

  const describedBy = (field: LeadFormField, hint?: boolean) =>
    cn(hint && id(`${field}-hint`), errors[field] && id(`${field}-error`)) || undefined;

  const field = (name: LeadFormField, label: string, optional: boolean, control: React.ReactNode, hint?: string) => (
    <div className="grid gap-xs">
      <Label htmlFor={id(name)}>
        {label}
        {optional ? <span className="font-normal text-text-muted"> (optional)</span> : null}
      </Label>
      {hint ? (
        <p id={id(`${name}-hint`)} className="text-label font-normal text-text-muted">
          {hint}
        </p>
      ) : null}
      {control}
      <FieldError id={id(`${name}-error`)}>{errors[name]?.message}</FieldError>
    </div>
  );

  const inputProps = (name: LeadFormField, hint?: boolean) => ({
    id: id(name),
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': describedBy(name, hint),
    ...register(name),
  });

  return (
    <form noValidate onSubmit={onSubmit} onFocusCapture={preloadValidation} onPointerEnter={preloadValidation} aria-labelledby={labelledBy} className="mt-md grid gap-md">
      <div ref={resultRef} tabIndex={-1} role="status" aria-live="polite" className="empty:hidden">
        {result?.kind === 'success' ? (
          <Alert variant="success" role="none" title="Quote request received">
            <p>Thank you. We will get back to you about your quote.</p>
          </Alert>
        ) : null}
        {result?.kind === 'error' ? (
          <Alert variant="error" role="none" title={result.title}>
            <p>{result.message}</p>
            {result.offerCall && phone ? (
              <p>
                Call us: <PhoneLink phone={phone} className="text-primary underline underline-offset-3" />
              </p>
            ) : null}
          </Alert>
        ) : null}
      </div>

      {field('name', 'Name', false, <Input autoComplete="name" required aria-required="true" {...inputProps('name')} />)}
      {field(
        'phone',
        'Phone',
        false,
        <Input type="tel" autoComplete="tel" inputMode="tel" required aria-required="true" className="tabular-nums" {...inputProps('phone')} />,
      )}
      {field(
        'zip',
        'ZIP code',
        false,
        <Input
          autoComplete="postal-code"
          inputMode="numeric"
          required
          aria-required="true"
          className="max-w-[10rem] tabular-nums"
          {...inputProps('zip')}
        />,
      )}
      {services.length > 0
        ? field(
            'service',
            'Service',
            true,
            <select
              className={cn(fieldClasses(Boolean(errors.service)), 'appearance-auto')}
              // Server-rendered selection, so the preselected service shows before hydration.
              defaultValue={preselected}
              {...inputProps('service')}
            >
              <option value="">Not sure yet</option>
              {services.map((service) => (
                <option key={service.slug} value={service.slug}>
                  {service.name}
                </option>
              ))}
            </select>,
          )
        : null}
      {field('email', 'Email', true, <Input type="email" autoComplete="email" {...inputProps('email')} />)}
      {field('address', 'Address', true, <Input autoComplete="street-address" {...inputProps('address')} />)}
      {field(
        'description',
        'What needs to go?',
        true,
        <Textarea rows={4} maxLength={LEAD_LIMITS.description} {...inputProps('description', true)} />,
        'For example: an old couch, a mattress and boxes from the basement.',
      )}

      {/* Honeypot: hidden from people and from screen readers; bots that fill it are ignored. */}
      <div aria-hidden="true" inert className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
        <label htmlFor={id('qf_hp')}>Leave this field empty</label>
        <input id={id('qf_hp')} type="text" tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" data-bwignore data-form-type="other" {...register('qf_hp')} />
      </div>

      <Button type="submit" loading={isSubmitting} className="w-full">
        {isSubmitting ? 'Sending…' : 'Get my free quote'}
      </Button>
    </form>
  );
}
