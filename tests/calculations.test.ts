import { describe, expect, it, vi } from 'vitest';
import { nearestSeg, segments } from '@/lib/geo';
import { frequencyMagnitude } from '@/lib/seismo';
import type { Quake } from '@/lib/types';
import { load } from './helpers';

// terrain.ts registers map tile protocols on import; the arithmetic under test needs no map
vi.mock('maplibre-gl', () => ({ default: { addProtocol() {} }, addProtocol() {} }));
const terrain = await import('@/lib/terrain');

describe('slope', () => {
  it('reads 30° on a 30° plane, including the tile edges', () => {
    const cell = 50, dem = new Float32Array(256 * 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) dem[y * 256 + x] = x * cell * Math.tan(Math.PI / 6);
    const worst = terrain.slopeDegrees(dem, cell)!.reduce((m: number, v: number) => Math.max(m, Math.abs(v - 30)), 0);
    expect(worst).toBeLessThan(0.05);
  });
});

describe('fault proximity score', () => {
  const faults = segments(load('kz-faults'), (p) => p.kind === 'fault');
  it.each([[6, 77, 43], [9, 77, 43.2], [12, 77.4, 43.3], [9, 84, 49], [13, 68.52, 43.52]])('matches true ground distance at zoom %i near %f, %f', (z, lon, lat) => {
    terrain.setFaultLines(faults);
    const n = 2 ** z, rad = Math.PI / 180;
    const x = Math.floor(((lon + 180) / 360) * n), y = Math.floor(((1 - Math.asinh(Math.tan(lat * rad)) / Math.PI) / 2) * n);
    const score = terrain.faultProximity(z, x, y, 10);
    let worst = 0;
    for (let j = 3; j < 256; j += 23) for (let i = 3; i < 256; i += 23) {
      const lo = ((x + (i + 0.5) / 256) / n) * 360 - 180;
      const la = Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + (j + 0.5) / 256)) / n))) / rad;
      worst = Math.max(worst, Math.abs(Math.max(0, 1 - nearestSeg(faults, lo, la).km / 10) - (score ? score[j * 256 + i] : 0)));
    }
    expect(worst).toBeLessThan(0.03);
  });
});

describe('b-value', () => {
  it('recovers 1.0 from a synthetic catalogue built with b = 1.0', () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const quakes = Array.from({ length: 40000 }, () => ({ mag: Math.round((3.95 - Math.log10(random())) * 10) / 10 })) as Quake[];
    expect(Math.abs(frequencyMagnitude(quakes).b! - 1)).toBeLessThan(0.03);
  });
});
