import { describe, expect, it } from 'vitest';
import { DOCUMENTED } from '@/lib/events.documented';
import { PLACES, TYPE_ORDER } from '@/lib/events';
import { fcContains } from '@/lib/geo';
import { localRegion, t } from '@/lib/i18n';
import { load } from './helpers';

const border = load('kz-border');
const regions = load('kz-adm1');
const LANGS = ['ru', 'kk'] as const;
/** Not a region: the epicentre lies on the border with Kyrgyzstan. */
const NO_REGION = ['Kazakhstan–Kyrgyzstan border'];

describe('event records', () => {
  it('have unique ids', () => {
    expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length);
  });

  it.each(PLACES.map((p) => [p.id, p] as const))('%s is complete, sourced and in the right place', (_, p) => {
    expect(TYPE_ORDER).toContain(p.type);
    expect(['A', 'B', 'C']).toContain(p.verification);
    expect(p.sourceLinks?.length, 'source links').toBeGreaterThan(0);
    for (const link of p.sourceLinks!) { expect(link.label.trim()).not.toBe(''); expect(() => new URL(link.url)).not.toThrow(); }
    expect(fcContains(border, p.lon, p.lat), 'inside the border').toBe(true);
    if (!NO_REGION.includes(p.region)) {
      const region = regions.features.filter((f) => f.properties?.shapeName === p.region);
      expect(region, `region ${p.region} exists`).toHaveLength(1);
      expect(fcContains({ type: 'FeatureCollection', features: region }, p.lon, p.lat), `inside ${p.region}`).toBe(true);
    }
    if (p.date) {
      expect(p.date).toMatch(/^\d{4}-\d\d-\d\d$/);
      expect(new Date(`${p.date}T00:00:00Z`).toISOString().slice(0, 10), 'a real calendar day').toBe(p.date);
      expect(Number(p.date.slice(0, 4))).toBe(p.year);
      expect(Date.parse(p.date)).toBeLessThanOrEqual(Date.now());
    }
  });

  it.each(LANGS)('are translated into %s', (lang) => {
    const missing = PLACES.flatMap((p) => [
      p.name[lang] ? '' : `${p.id} name`,
      ...[p.note, p.trigger].map((s) => (s && t(lang, s) === s ? `${p.id}: ${s}` : '')),
    ]).filter(Boolean);
    expect(missing).toEqual([]);
  });

  it('documented events all carry a year', () => {
    expect(DOCUMENTED.filter((p) => !p.year).map((p) => p.id)).toEqual([]);
  });

  it('region names are translated', () => {
    for (const f of regions.features) for (const lang of LANGS) {
      expect(localRegion(String(f.properties!.shapeName), lang)).toMatch(/[а-яё]/i);
    }
  });
});
