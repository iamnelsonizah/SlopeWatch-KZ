import { describe, expect, it } from 'vitest';
import { fcContains, nearestSeg, segments } from '@/lib/geo';
import { localCity } from '@/lib/i18n';
import { load, names, rings } from './helpers';

const border = load('kz-border');
const regions = load('kz-adm1');
const cities = load('kz-cities');
const faults = segments(load('kz-faults'), (p) => p.kind === 'fault');

describe('regions', () => {
  it('are the 17 regions and 3 cities in place since 2022', () => {
    expect(names(regions).sort()).toEqual([
      'Abai', 'Akmola', 'Aktobe', 'Almaty', 'Almaty city', 'Astana city', 'Atyrau', 'East Kazakhstan', 'Jambyl', 'Jetisu', 'Karaganda', 'Kostanay',
      'Kyzylorda', 'Mangystau', 'North Kazakhstan', 'Pavlodar', 'Shymkent city', 'Turkistan', 'Ulytau', 'West Kazakhstan',
    ]);
  });

  it('include Baikonur, which is leased to Russia but part of Kazakhstan', () => {
    expect(fcContains(border, 63.317, 45.617)).toBe(true);
    const home = regions.features.filter((f) => fcContains({ type: 'FeatureCollection', features: [f] }, 63.317, 45.617));
    expect(home.map((f) => f.properties!.shapeName)).toEqual(['Kyzylorda']);
  });

  it('cover the country once: no gaps and no overlaps', () => {
    const wrong: string[] = [];
    let inside = 0;
    for (let lon = 46.53; lon < 87.4; lon += 0.31) for (let lat = 40.57; lat < 55.5; lat += 0.23) {
      if (!fcContains(border, lon, lat)) continue;
      inside++;
      const hits = regions.features.filter((f) => fcContains({ type: 'FeatureCollection', features: [f] }, lon, lat));
      if (hits.length !== 1) wrong.push(`${lon.toFixed(2)},${lat.toFixed(2)}: ${hits.length}`);
    }
    expect(inside).toBeGreaterThan(3000);
    expect(wrong).toEqual([]);
  });
});

describe('cities', () => {
  it.each(cities.features.map((f) => [String(f.properties!.name), f] as const))('%s has a region, a population and a matching fault distance', (name, f) => {
    const [lon, lat] = (f.geometry as GeoJSON.Point).coordinates;
    const home = regions.features.filter((r) => r.properties!.shapeName === f.properties!.region);
    expect(home).toHaveLength(1);
    expect(fcContains({ type: 'FeatureCollection', features: home }, lon, lat)).toBe(true);
    expect(f.properties!.pop).toBeGreaterThan(0);
    // the table is computed in Python, the place report in the browser: both must agree
    const km = nearestSeg(faults, lon, lat).km;
    expect(Math.abs(km - f.properties!.faultKm) / Math.max(20, f.properties!.faultKm)).toBeLessThan(0.03);
    for (const lang of ['ru', 'kk'] as const) expect(localCity(name, lang)).toMatch(/[а-яё]/i);
  });
});

describe('earthquake margin', () => {
  it('reaches 100 km past the border, and no further', () => {
    const context = load('kz-context');
    const edge = segments({ type: 'FeatureCollection', features: rings(border).map((coordinates) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } })) }, () => true);
    const wrong: string[] = [];
    let near = 0;
    for (let lon = 44.6; lon < 89.5; lon += 0.83) for (let lat = 39.3; lat < 57; lat += 0.57) {
      if (fcContains(border, lon, lat)) continue;
      const km = nearestSeg(edge, lon, lat).km;
      const kept = fcContains(context, lon, lat);
      if (kept) near++;
      if ((km < 97 && !kept) || (km > 103 && kept)) wrong.push(`${lon.toFixed(2)},${lat.toFixed(2)}: ${km.toFixed(0)} km`);
    }
    expect(near).toBeGreaterThan(100);
    expect(wrong).toEqual([]);
  });
});
