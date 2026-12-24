import { PLACES } from './events';
import { fcContains, haversineKm, nearestSeg, type LL, type Seg } from './geo';
import { LANDMARKS, landmarkName, type Landmark } from './landmarks';
import { localCity, localRegion, t } from './i18n';
import type { FC, Lang, LoadState, Place, Quake } from './types';

/** Radius used for "nearby" earthquakes and records in a place report. */
export const NEARBY_KM = 50;
export const NEARBY_MAG = 4;

export interface PlacePoint { lon: number; lat: number; /** the visitor's own position is never written into the link */ mine?: boolean }
export interface PlaceFacts {
  /** null while the border file is missing, so "outside" is never guessed */
  inside: boolean | null;
  faultKm: number | null;
  faultSlip: string | null;
  /** null when the catalogue is not loaded or does not cover the point */
  quakes: { count: number; strongest: Quake | null } | null;
  records: { place: Place; km: number }[];
}

export function placeFacts(pt: PlacePoint, border: FC, faultSegs: Seg[], quakes: Quake[], quakeState: LoadState): PlaceFacts {
  const here: LL = [pt.lon, pt.lat];
  const inside = border.features.length ? fcContains(border, pt.lon, pt.lat) : null;
  const { km, seg } = nearestSeg(faultSegs, pt.lon, pt.lat);
  let near: PlaceFacts['quakes'] = null;
  // Earthquakes are only kept in and just around Kazakhstan, so a count elsewhere would be falsely low.
  if (quakeState === 'ok' && inside) {
    const hits = quakes.filter((q) => q.mag >= NEARBY_MAG && haversineKm(here, [q.lon, q.lat]) <= NEARBY_KM);
    near = { count: hits.length, strongest: hits.reduce<Quake | null>((best, q) => (!best || q.mag > best.mag ? q : best), null) };
  }
  return {
    inside,
    faultKm: Number.isFinite(km) ? km : null,
    faultSlip: seg?.props.slipLabel ?? null,
    quakes: near,
    records: PLACES.map((place) => ({ place, km: haversineKm(here, [place.lon, place.lat]) })).filter((r) => r.km <= NEARBY_KM).sort((a, b) => a.km - b.km),
  };
}

/** Names a point from the nearest landmark or city; empty when nothing known is close. */
export function placeLabel(pt: PlacePoint, cities: FC, lang: Lang): string {
  const here: LL = [pt.lon, pt.lat];
  const landmark = LANDMARKS.find((l) => haversineKm(here, l.center) <= 0.5);
  if (landmark) return landmarkName(landmark, lang);
  let best = Infinity, city = '';
  for (const f of cities.features) {
    const km = haversineKm(here, (f.geometry as GeoJSON.Point).coordinates as LL);
    if (km < best) { best = km; city = String(f.properties?.name ?? ''); }
  }
  if (!city || best > 200) return '';
  return best <= 1 ? localCity(city, lang) : t(lang, '{km} km from {city}', { km: Math.round(best), city: localCity(city, lang) });
}

// ---------- place search ----------
export type PlaceHit =
  | { kind: 'city'; id: string; name: string; sub: string; lon: number; lat: number }
  | { kind: 'region'; id: string; name: string; sub: string; bounds: [LL, LL] }
  | { kind: 'landmark'; id: string; name: string; sub: string; landmark: Landmark };

const LANGS: Lang[] = ['en', 'ru', 'kk'];
/** Other spellings in common use, keyed by the name in kz-cities.geojson. */
const ALIASES: Record<string, string[]> = {
  Almaty: ['Alma-Ata', 'Алма-Ата'], Astana: ['Nur-Sultan', 'Нур-Султан', 'Нұр-Сұлтан'], Oskemen: ['Ust-Kamenogorsk', 'Усть-Каменогорск', 'Өскемен'], Semey: ['Semipalatinsk', 'Семипалатинск'],
  Kostanay: ['Qostanay', 'Kustanai', 'Кустанай'], Aktau: ['Aqtau', 'Mangyshlak', 'Мангышлак'], Oral: ['Uralsk', 'Уральск'], Petropavlovsk: ['Petropavl', 'Петропавл'],
  Qonaev: ['Konaev', 'Kapchagay', 'Kapshagay', 'Qapshaghay', 'Капчагай', 'Капшагай', 'Қапшағай'], Taldyqorghan: ['Taldykorgan', 'Талдыкорган'], Altai: ['Altay', 'Zyryanovsk', 'Зыряновск'],
  Kandyagash: ['Oktyabrsk', 'Октябрьск'], Zhanaarka: ['Atasu', 'Атасу'], Kyzylorda: ['Qyzylorda'], Karaganda: ['Qaraghandy'], Zhezqazghan: ['Zhezkazgan', 'Jezkazgan'], Esik: ['Issyk', 'Иссык'], Balqash: ['Balkhash'], Ayakoz: ['Ayagoz'], Aktobe: ['Aqtobe'], Shonzhy: ['Chundzha'], Temirlan: ['Темирлановка'], Zhanaozen: ['Novy Uzen', 'Новый Узень'], Satpayev: ['Satbayev'], Kaskelen: ['Qaskelen'], Shu: ['Chu'],
};
const fold = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[-–—\s]+/g, ' ').trim();

function bounds(g: GeoJSON.Geometry): [LL, LL] | null {
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  for (const p of polys) for (const [x, y] of p[0]) { w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y); }
  return Number.isFinite(w) ? [[w, s], [e, n]] : null;
}

/** Cities, landmarks and regions whose name in any language matches; names that start with the query come first. */
export function searchPlaces(query: string, cities: FC, regions: FC, lang: Lang, limit = 6): PlaceHit[] {
  const q = fold(query);
  if (q.length < 2) return [];
  const out: { rank: number; hit: PlaceHit }[] = [];
  const add = (names: string[], hit: PlaceHit, order: number) => {
    const folded = names.map(fold);
    const rank = folded.some((n) => n === q) ? 0 : folded.some((n) => n.startsWith(q)) ? 1 : folded.some((n) => n.includes(q)) ? 2 : -1;
    if (rank >= 0) out.push({ rank: rank * 10 + order, hit });
  };
  for (const f of cities.features) {
    const name = String(f.properties?.name ?? '');
    const [lon, lat] = (f.geometry as GeoJSON.Point).coordinates;
    const names = [name, ...LANGS.map((l) => localCity(name, l))];
    const matches = (n: string) => fold(n).includes(q);
    // Found only by another spelling: show that spelling too, so the result is recognisable.
    const alias = names.some(matches) ? undefined : ALIASES[name]?.find(matches);
    add([...names, ...(ALIASES[name] ?? [])], { kind: 'city', id: `city-${name}`, name: alias ? `${localCity(name, lang)} (${alias})` : localCity(name, lang), sub: `${t(lang, 'City')} · ${localRegion(String(f.properties?.region ?? ''), lang)}`, lon, lat }, 0);
  }
  for (const l of LANDMARKS) add(LANGS.map((x) => landmarkName(l, x)), { kind: 'landmark', id: `landmark-${l.id}`, name: landmarkName(l, lang), sub: t(lang, 'Landmark · opens in 3D'), landmark: l }, 1);
  for (const f of regions.features) {
    const name = String(f.properties?.shapeName ?? '');
    const b = f.geometry && bounds(f.geometry);
    // "Almaty city" and "Astana city" are already offered as cities
    if (b && !name.endsWith(' city')) add([name, ...LANGS.map((x) => localRegion(name, x))], { kind: 'region', id: `region-${name}`, name: localRegion(name, lang), sub: t(lang, 'Region'), bounds: b }, 2);
  }
  return out.sort((a, b) => a.rank - b.rank || a.hit.name.localeCompare(b.hit.name, lang)).slice(0, limit).map((x) => x.hit);
}

