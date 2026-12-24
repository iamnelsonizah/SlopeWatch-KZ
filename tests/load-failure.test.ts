import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOAD_FAILURE_ID, LOAD_FAILURE_SCRIPT, LOAD_FAILURE_TEXT, markAtlasStarted } from '@/lib/load-failure';

/** Runs the inline script against a small stand-in for the page. */
function page(language?: string) {
  const shown: any[] = [];
  const on: Record<string, (event?: any) => void> = {};
  const element = (tag: string) => ({ tag, children: [] as any[], setAttribute() {}, appendChild(c: any) { this.children.push(c); }, remove() { shown.length = 0; } });
  const window: any = { addEventListener: (name: string, fn: any) => { on[name] = fn; } };
  const document = {
    body: { appendChild: (el: any) => shown.push(el) },
    createElement: element,
    getElementById: (id: string) => shown.find((el) => el.id === id) ?? null,
  };
  const location = { reload: vi.fn() };
  new Function('window', 'document', 'localStorage', 'location', LOAD_FAILURE_SCRIPT)(window, document, { getItem: () => language ?? null }, location);
  vi.stubGlobal('window', window);
  vi.stubGlobal('document', document);
  const fail = (src: string, tagName = 'SCRIPT') => on.error({ target: { tagName, src } });
  return { shown, on, fail, location, text: () => shown[0]?.children[0].textContent };
}
const CHUNK = 'https://example.org/_next/static/chunks/abc.js';

describe('message for a failed load', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

  it('appears once when a script of the site fails, and its button reloads', () => {
    const p = page();
    p.fail(CHUNK);
    p.fail(CHUNK);
    expect(p.shown).toHaveLength(1);
    expect(p.shown[0].id).toBe(LOAD_FAILURE_ID);
    p.on.click({ target: {} });
    expect(p.location.reload).not.toHaveBeenCalled();
    p.on.click({ target: p.shown[0].children[1] });
    expect(p.location.reload).toHaveBeenCalledOnce();
  });

  it('uses the saved language, and English for an unknown one', () => {
    for (const lang of ['en', 'ru', 'kk'] as const) {
      const p = page(lang);
      p.fail(CHUNK);
      expect(p.text()).toBe(LOAD_FAILURE_TEXT[lang].message);
    }
    const p = page('xx');
    p.fail(CHUNK);
    expect(p.text()).toBe(LOAD_FAILURE_TEXT.en.message);
  });

  it('ignores other scripts, images and ordinary errors', () => {
    const p = page();
    p.fail('https://static.cloudflareinsights.com/beacon.min.js');
    p.fail('https://tiles.example.org/1/2/3.png', 'IMG');
    p.on.error({ target: {} });
    expect(p.shown).toHaveLength(0);
  });

  it('appears when the app never starts, and not when it does', () => {
    vi.useFakeTimers();
    const dead = page();
    dead.on.load();
    vi.advanceTimersByTime(60_000);
    expect(dead.shown).toHaveLength(1);
    markAtlasStarted(); // a late start takes the message away
    expect(dead.shown).toHaveLength(0);

    const alive = page();
    markAtlasStarted();
    alive.on.load();
    vi.advanceTimersByTime(60_000);
    expect(alive.shown).toHaveLength(0);
  });
});
