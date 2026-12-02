import { expect, test } from 'bun:test';
import { handle } from '../src/index.js';
import { SITE_LANGS } from '../src/page.js';

const fetchPage = async (path, headers = {}) => {
  const res = await handle(new Request(`https://host.flisk.si${path}`, { headers }));
  return { status: res.status, location: res.headers.get('location'), html: await res.text() };
};

// The pill is the one <details class="lang"> in the header; its menu has no nested <details>.
const pill = (html) => html.match(/<details class="lang">([\s\S]*?)<\/details>/)?.[1] ?? '';
const rows = (html) =>
  [...pill(html).matchAll(/<a href="([^"]*)" hreflang="([^"]+)" lang="([^"]+)"( aria-current="true")?>([^<]+)<\/a>/g)].map(
    (m) => ({ href: m[1], hreflang: m[2], lang: m[3], current: Boolean(m[4]), name: m[5] }),
  );
const summary = (html) => pill(html).match(/<summary aria-label="Language">[\s\S]*?<span>([^<]+)<\/span><\/summary>/)?.[1];

test('the site serves exactly the English and Chinese languages, English first', () => {
  expect(SITE_LANGS.map((l) => [l.code, l.native_name, l.home_path])).toEqual([
    ['en', 'English', '/'],
    ['zh', '中文', '/zh/'],
  ]);
});

test('the home page pill lists both languages in order and marks English as current', async () => {
  const { html } = await fetchPage('/');
  expect(summary(html)).toBe('EN');
  expect(rows(html)).toEqual([
    { href: '/', hreflang: 'en', lang: 'en', current: true, name: 'English' },
    { href: '/zh/', hreflang: 'zh', lang: 'zh-Hans', current: false, name: '中文' },
  ]);
  expect(html.match(/<details class="lang">/g)).toHaveLength(1);
  expect(html).toContain('<summary aria-label="Language">');
});

test('the Chinese home page marks Chinese as current and links English to /', async () => {
  const { html } = await fetchPage('/zh/');
  expect(summary(html)).toBe('中文');
  expect(rows(html)).toEqual([
    { href: '/', hreflang: 'en', lang: 'en', current: false, name: 'English' },
    { href: '/zh/', hreflang: 'zh', lang: 'zh-Hans', current: true, name: '中文' },
  ]);
});

test('an English-only page links its current language to the same page, and Chinese to the Chinese home page', async () => {
  const { html } = await fetchPage('/rating');
  expect(rows(html).map((r) => [r.href, r.current])).toEqual([
    ['/rating', true],
    ['/zh/', false],
  ]);
});

test('the pill script handles Escape and outside clicks, and nothing redirects by browser language', async () => {
  const { html, status, location } = await fetchPage('/', { 'accept-language': 'zh-CN,zh;q=0.9', 'user-agent': 'Mozilla/5.0' });
  expect(status).toBe(200);
  expect(location).toBeNull();
  expect(html).toContain("e.key==='Escape'");
  expect(html).not.toContain('navigator.language');
  expect(html).not.toContain('http-equiv="refresh"');
});

test('the current-language checkmark is a real CSS escape, not legacy octal text', async () => {
  const { html } = await fetchPage('/');
  // The served CSS must contain the escape \2713 (a backslash, then the hex code point) so the browser draws a check mark.
  expect(html).toContain('.lang-menu a[aria-current="true"]::after{content:"\\2713"}');
  expect(html).not.toContain('content:"\u00b93"');
});

test('the pill has a globe icon and no chevron', async () => {
  const { html } = await fetchPage('/');
  const p = pill(html);
  expect(p.match(/<svg/g)).toHaveLength(1);
  expect(p).not.toMatch(/chevron|▾|▼|⌄|&#9662;|&#9660;/i);
  expect(html).not.toMatch(/\.lang>summary::after/);
});

test('the pill sits in the header after the nav and before the call to action, never inside the nav', async () => {
  const { html } = await fetchPage('/');
  const top = html.indexOf('<div class="top');
  const navEnd = html.indexOf('</nav>', top);
  const lang = html.indexOf('<details class="lang">');
  const cta = html.indexOf('<a class="cta"', top);
  expect(top).toBeGreaterThan(-1);
  expect(navEnd).toBeLessThan(lang);
  expect(lang).toBeLessThan(cta);
  expect(html.slice(top, lang)).not.toContain('<details');
});

test('the header keeps the pill on one line at every width', async () => {
  const { html } = await fetchPage('/');
  // Widths 420, 720, 1100 and 1568 px were measured in a headless browser (see the PR); these rules keep the pill from wrapping
  // and let the nav scroll rather than push the call to action off the 980px frame.
  expect(html).toMatch(/\.top \.lang>summary\{[^}]*white-space:nowrap/);
  expect(html).toMatch(/\.top \.lang\{[^}]*flex:0 0 auto/);
  expect(html).toMatch(/\.top nav\{[^}]*min-width:0;overflow-x:auto/);
});
