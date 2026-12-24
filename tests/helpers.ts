import { readFileSync } from 'node:fs';
import type { FC } from '@/lib/types';

export const load = (name: string): FC => JSON.parse(readFileSync(`public/data/${name}.geojson`, 'utf8')) as FC;
/** Rings of every polygon in a collection. */
export const rings = (fc: FC): number[][][] => fc.features.flatMap(({ geometry: g }) =>
  g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : []);
export const names = (fc: FC) => fc.features.map((f) => String(f.properties?.shapeName ?? f.properties?.name));
