import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Alert } from './alert';
import { Button } from './button';
import { FieldError } from './field-error';
import { Input } from './input';
import { Label } from './label';
import { Textarea } from './textarea';

const html = (node: React.ReactElement) => renderToStaticMarkup(node);

describe('Button', () => {
  it('is type="button" unless told otherwise, so it never submits a form by accident', () => {
    expect(html(<Button>Call</Button>)).toContain('type="button"');
    expect(html(<Button type="submit">Get my free quote</Button>)).toContain('type="submit"');
  });

  it('loading disables it, marks it busy and shows a spinner before the label', () => {
    const markup = html(<Button loading>Sending…</Button>);
    expect(markup).toContain('disabled=""');
    expect(markup).toContain('aria-busy="true"');
    expect(markup).toMatch(/<svg[^>]*aria-hidden="true"[^>]*>.*<\/svg>Sending…/);
  });

  it('is enabled and not busy by default', () => {
    const markup = html(<Button>Call</Button>);
    expect(markup).not.toContain('disabled=""');
    expect(markup).not.toContain('aria-busy');
  });

  it('asChild renders the child (a link) with button styles and no button attributes', () => {
    const markup = html(
      <Button asChild variant="secondary">
        <a href="/contact">Free quote</a>
      </Button>,
    );
    expect(markup).toMatch(/^<a [^>]*href="\/contact"[^>]*>Free quote<\/a>$/);
    expect(markup).toContain('border-primary');
    expect(markup).not.toContain('type=');
  });
});

describe('Alert', () => {
  it.each([
    ['error', 'alert'],
    ['success', 'status'],
    ['warning', 'status'],
    ['info', 'status'],
  ] as const)('%s uses role="%s" by default', (variant, role) => {
    expect(html(<Alert variant={variant} title="Title" />)).toContain(`role="${role}"`);
  });

  it('lets the caller override the role', () => {
    expect(html(<Alert variant="error" title="Title" role="none" />)).toContain('role="none"');
  });

  it('pairs the tinted background with an icon and a bold title', () => {
    const markup = html(<Alert variant="error" title="We couldn't send that">Try again.</Alert>);
    expect(markup).toContain('bg-error-tint');
    expect(markup).toMatch(/<svg[^>]*aria-hidden="true"/);
    expect(markup).toContain('font-bold text-error');
    expect(markup).toContain('Try again.');
  });
});

describe('form fields', () => {
  it.each([
    ['Input', (invalid?: 'true') => <Input aria-invalid={invalid} />],
    ['Textarea', (invalid?: 'true') => <Textarea aria-invalid={invalid} />],
  ] as const)('%s shows the error border only when aria-invalid', (_name, render) => {
    expect(html(render('true'))).toContain('border-error');
    expect(html(render())).not.toContain('border-error');
    expect(html(render())).toContain('border-border');
  });

  it('FieldError renders nothing without a message, and an icon with one', () => {
    expect(html(<FieldError id="zip-error" />)).toBe('');
    const markup = html(<FieldError id="zip-error">Enter a 5-digit ZIP, like 02139.</FieldError>);
    expect(markup).toContain('id="zip-error"');
    expect(markup).toMatch(/<svg[^>]*aria-hidden="true"/);
  });

  it('Label is a native label in the label type style', () => {
    expect(html(<Label htmlFor="zip">ZIP code</Label>)).toBe('<label class="block text-label text-text" for="zip">ZIP code</label>');
  });
});
