import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Markdown, parseBlocks, safeHref } from './markdown';

const render = (source: string) => renderToStaticMarkup(<Markdown source={source} />);

// The only elements the renderer may produce, and the only attributes.
const ALLOWED_TAGS = new Set(['div', 'p', 'h3', 'ul', 'ol', 'li', 'strong', 'em', 'a']);
const ALLOWED_ATTRIBUTES = new Set(['class', 'href', 'rel']);

/** Fails unless the markup is only allowed elements, allowed attributes, safe links and escaped text. */
function expectOnlyAllowedOutput(markup: string) {
  for (const [, tag, attributes] of markup.matchAll(/<\/?([a-zA-Z][\w-]*)([^>]*)>/g)) {
    expect(ALLOWED_TAGS, `unexpected <${tag}>`).toContain(tag);
    for (const [, name] of attributes.matchAll(/\s([^\s=]+)=/g)) {
      expect(ALLOWED_ATTRIBUTES, `unexpected attribute ${name} on <${tag}>`).toContain(name);
    }
  }
  for (const [, href] of markup.matchAll(/href="([^"]*)"/g)) {
    expect(href).toMatch(/^(\/(?![/\\])|https:\/\/)/);
  }
  // Every "<" in the output starts an allowed tag: raw markup from the source is escaped.
  const stripped = markup.replace(/<\/?(div|p|h3|ul|ol|li|strong|em|a)(\s[^>]*)?>/g, '');
  expect(stripped).not.toMatch(/[<>]/);
}

describe('Markdown: supported syntax', () => {
  it('renders paragraphs, joining single line breaks', () => {
    const markup = render('First line\nsame paragraph.\n\nSecond paragraph.');
    expect(markup).toContain('<p>First line same paragraph.</p><p>Second paragraph.</p>');
  });

  it('renders every heading level as h3 (the section is an h2)', () => {
    expect(render('# One\n\n### Three ###\n\n###### Six')).toMatch(/<h3[^>]*>One<\/h3><h3[^>]*>Three<\/h3><h3[^>]*>Six<\/h3>/);
    expect(render('#not a heading')).toContain('<p>#not a heading</p>');
  });

  it('renders bullet and numbered lists', () => {
    const markup = render('- one\n* two\n+ three\n\n1. first\n2) second\n   continued');
    expect(markup).toMatch(/<ul class="[^"]*list-disc[^"]*"><li>one<\/li><li>two<\/li><li>three<\/li><\/ul>/);
    expect(markup).toMatch(/<ol class="[^"]*list-decimal[^"]*"><li>first<\/li><li>second continued<\/li><\/ol>/);
  });

  it('renders bold and italic, nested', () => {
    expect(render('A **bold *and italic* part** and *italic*.')).toContain(
      '<p>A <strong>bold <em>and italic</em> part</strong> and <em>italic</em>.</p>',
    );
  });

  it('links site paths and https URLs', () => {
    const markup = render('See [the contact page](/contact) or [a guide](https://example.com/guide?a=1&b=2).');
    expect(markup).toContain('<a href="/contact">the contact page</a>');
    expect(markup).toContain('<a href="https://example.com/guide?a=1&amp;b=2" rel="noopener noreferrer">a guide</a>');
    expectOnlyAllowedOutput(markup);
  });

  it('keeps escaped punctuation literal', () => {
    expect(render('\\*not italic\\* and \\[not a link\\](/x)')).toContain('<p>*not italic* and [not a link](/x)</p>');
  });

  it('leaves unmatched markers as text', () => {
    expect(render('2 * 3 = 6, a lone ** and a [bracket')).toContain('<p>2 * 3 = 6, a lone ** and a [bracket</p>');
  });

  it('renders nothing for an empty or blank source', () => {
    expect(parseBlocks('')).toEqual([]);
    expect(parseBlocks(' \n\n\t\n')).toEqual([]);
  });
});

describe('Markdown: hostile input is always escaped text or allowed elements', () => {
  const cases: [string, string][] = [
    ['a script tag', '<script>alert(1)</script>'],
    ['a script tag inside bold', '**<script>alert(1)</script>**'],
    ['an img onerror', '<img src=x onerror=alert(1)>'],
    ['an iframe', '<iframe src="https://example.com"></iframe>'],
    ['an inline event handler', '<p onclick="alert(1)">x</p>'],
    ['a style tag', '<style>body{display:none}</style>'],
    ['an HTML comment', '<!-- hidden --> visible'],
    ['a javascript: link', '[click](javascript:alert(1))'],
    ['a JavaScript: link in mixed case with spaces', '[click]( JaVaScRiPt:alert(1) )'],
    ['an encoded javascript: link', '[click](javascript&#58;alert(1))'],
    ['a data: link', '[click](data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==)'],
    ['a vbscript: link', '[click](vbscript:msgbox(1))'],
    ['a protocol-relative link', '[click](//evil.example.com)'],
    ['a backslash host link', '[click](/\\evil.example.com)'],
    ['an http link', '[click](http://example.com)'],
    ['a credentials link', '[click](https://user:pass@example.com)'],
    ['a link whose text is HTML', '[<img src=x onerror=alert(1)>](/contact)'],
    ['a link inside a link', '[outer [inner](/a)](/b)'],
    ['an image', '![alt](https://example.com/x.png)'],
    ['nested emphasis twelve deep', `${'**'.repeat(12)}deep${'**'.repeat(12)}`],
    ['nested brackets', '[[[[[[[[[[x](/a)]]]]]]]]]]'],
    ['a heading with HTML', '## <b onmouseover=alert(1)>x</b>'],
    ['a list item with HTML', '- <a href="javascript:alert(1)">x</a>'],
    ['quotes and ampersands', `"double" 'single' & &amp; &lt;b&gt;`],
    ['an attribute breakout attempt in a link', '[x](/a" onmouseover="alert(1))'],
    ['control and zero-width characters', 'a\u0000b​c‮d'],
  ];

  it.each(cases)('%s', (_name, source) => {
    const markup = render(source);
    expectOnlyAllowedOutput(markup);
    expect(markup).not.toMatch(/<(script|img|iframe|style|svg|object|embed|form|input|b)\b/i);
    // Event-handler attributes on a real element (escaped text may still read "onerror=").
    expect(markup).not.toMatch(/<[a-z][^>]*\son\w+=/i);
    expect(markup).not.toMatch(/href="(?!\/(?![/\\])|https:\/\/)/);
  });

  it('shows raw HTML as visible text', () => {
    expect(render('<script>alert(1)</script>')).toContain('<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
  });

  it('shows a refused link as its text only', () => {
    expect(render('[click](javascript:alert(1)) here')).toContain('<p>click here</p>');
    expect(render('[click](data:text/html,x)')).toContain('<p>click</p>');
  });
});

describe('Markdown: size and speed', () => {
  it('renders a very long line without breaking it apart or slowing down', () => {
    const word = 'x'.repeat(5_000);
    const markup = render(`${word} ${'word '.repeat(20_000)}`);
    expect(markup).toContain(word);
    // The wrapper lets long words wrap instead of overflowing a 320px screen.
    expect(markup).toContain('[overflow-wrap:anywhere]');
  });

  it.each([
    ['unmatched bold markers', '**a '.repeat(20_000)],
    ['unmatched italic markers', '*a '.repeat(30_000)],
    ['unmatched brackets', '[a '.repeat(30_000)],
    ['brackets without a URL', '[a] '.repeat(30_000)],
    ['links without a closing parenthesis', '[a](b '.repeat(20_000)],
    ['long destinations without a closing parenthesis', '[a](('.repeat(20_000)],
    ['long runs of spaces in a heading', `# a${' '.repeat(50_000)}b ##`],
    ['long runs of hashes', '#'.repeat(50_000)],
  ])('stays linear with %s', (_name, source) => {
    const started = performance.now();
    const markup = render(source);
    // A guard against quadratic blow-up, not a benchmark: a linear render takes a
    // few ms here, a quadratic one takes tens of seconds, so a loaded CI machine
    // has plenty of headroom.
    expect(performance.now() - started).toBeLessThan(3000);
    expectOnlyAllowedOutput(markup);
  });
});

describe('safeHref', () => {
  it.each([
    ['/contact', '/contact'],
    ['/services/residential-cleanouts#process', '/services/residential-cleanouts#process'],
    [' https://example.com/a ', 'https://example.com/a'],
  ])('allows %s', (input, expected) => {
    expect(safeHref(input)).toBe(expected);
  });

  it.each(['javascript:alert(1)', 'data:text/html,x', 'http://example.com', '//example.com', '/\\example.com', 'mailto:a@example.com', 'tel:123', 'contact', '#top', '/a b', 'https://u:p@example.com'])(
    'refuses %s',
    (input) => {
      expect(safeHref(input)).toBeNull();
    },
  );
});
