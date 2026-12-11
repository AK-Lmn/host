import { expect, test } from 'bun:test';
import { HOSTS } from '../src/hosts.js';
import { handle } from '../src/index.js';
import { ZH_HOSTS } from '../src/zh.js';

const get = async (path) => (await handle(new Request(`https://host.flisk.si${path}`))).text();
const hreflangs = (html) => [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map((m) => [m[1], m[2]]);
const want = [['en', 'https://host.flisk.si/'], ['zh', 'https://host.flisk.si/zh/'], ['x-default', 'https://host.flisk.si/']];

test('/zh/ is Simplified Chinese with its own canonical', async () => {
  const res = await handle(new Request('https://host.flisk.si/zh/'));
  expect(res.status).toBe(200);
  const html = await res.text();
  expect(html).toContain('<html lang="zh-Hans">');
  expect(html).toContain('<link rel="canonical" href="https://host.flisk.si/zh/">');
  expect(html).toContain('免费运行你的 AI 智能体');
});

test('/zh (no slash) serves the same page', async () => {
  expect(await get('/zh')).toBe(await get('/zh/'));
});

test('both languages declare en, zh and x-default', async () => {
  expect(hreflangs(await get('/'))).toEqual(want);
  expect(hreflangs(await get('/zh/'))).toEqual(want);
});

test('English stays the default at / with a canonical and no redirect', async () => {
  const res = await handle(new Request('https://host.flisk.si/', { headers: { 'accept-language': 'zh-CN,zh;q=0.9' } }));
  expect(res.status).toBe(200);
  const html = await res.text();
  expect(html).toContain('<html lang="en">');
  expect(html).toContain('<link rel="canonical" href="https://host.flisk.si/">');
});

test('the language pill links each language to the other and marks the current one', async () => {
  const home = await get('/');
  expect(home).toContain('<a href="/" hreflang="en" lang="en" aria-current="true">English</a>');
  expect(home).toContain('<a href="/zh/" hreflang="zh" lang="zh-Hans">中文</a>');
  const zh = await get('/zh/');
  expect(zh).toContain('<a href="/" hreflang="en" lang="en">English</a>');
  expect(zh).toContain('<a href="/zh/" hreflang="zh" lang="zh-Hans" aria-current="true">中文</a>');
});

test('the sitemap lists both languages with alternates', async () => {
  const xml = await get('/sitemap.xml');
  expect(xml).toContain('<loc>https://host.flisk.si/zh/</loc>');
  expect(xml).toContain('hreflang="zh" href="https://host.flisk.si/zh/"');
  expect(xml).toContain('hreflang="x-default" href="https://host.flisk.si/"');
});

test('every host catalog entry has a Chinese translation', () => {
  for (const host of HOSTS) {
    const entry = ZH_HOSTS[host.id];
    expect(entry, `missing ZH_HOSTS entry for ${host.id}`).toBeDefined();
    expect(entry.size.length).toBeGreaterThan(0);
    expect(entry.why.length).toBeGreaterThan(0);
    expect(entry.catch.length).toBeGreaterThan(0);
  }
});
