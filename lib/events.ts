import type { Lang, Place, PlaceType, Verification } from './types';
import { localRegion, t } from './i18n';

const TYPE_EN: Record<PlaceType, { label: string; plural: string; color: string }> = {
  landslide: { label: 'Landslide or rockslide', plural: 'Landslides and rockslides', color: '#b5562a' },
  mudflow: { label: 'Mudflow or debris flow', plural: 'Mudflows and debris flows', color: '#7a5a8c' },
  glacial: { label: 'Glacial or dammed lake', plural: 'Glacial and dammed lakes', color: '#2f8a9a' },
  quake: { label: 'Historic earthquake', plural: 'Historic earthquakes', color: '#b8322a' },
  protection: { label: 'Mitigation structure', plural: 'Mitigation structures', color: '#4a5560' },
};
export const TYPE_META: Record<PlaceType, { label: string; plural: string; color: string }> = TYPE_EN;
export const typeLabel = (type: PlaceType, lang: Lang, plural = false) => t(lang, TYPE_EN[type][plural ? 'plural' : 'label']);
export const TYPE_ORDER: PlaceType[] = ['landslide', 'mudflow', 'glacial', 'quake', 'protection'];

const mk = (
  type: PlaceType, id: string, en: string, ru: string, lat: number, lon: number, region: string,
  verification: Verification, kk: string, extra: Partial<Place> = {},
): Place => ({ id, type, name: { en, ru, kk }, lat, lon, region, verification, source: 'Published reference', ...extra });

/**
 * Curated landmarks, mostly around Almaty and the northern Tien Shan, the best-documented hazard area in Kazakhstan.
 * Earthquake dates are UTC, as in the USGS feed. Locations are approximate (marked on the map) and details are kept to what is widely documented.
 * NASA report points are kept separately from these curated landmarks; refresh them with npm run import:coolr.
 */
const CURATED: Place[] = [
  mk('quake', 'eq-1887-verny', '1887 Verny earthquake', 'Верненское землетрясение 1887 года', 43.2, 76.9, 'Almaty city', 'C', '1887 жылғы Верный жер сілкінісі', { year: 1887, date: '1887-06-08', magnitude: 7.3, magnitudeText: 'M 7.3–7.7', approx: true, trigger: 'Tectonic', note: 'Destroyed much of Verny (now Almaty) early on 9 June local time (8 June UTC). Catalogues list about M 7.3; a 2018 reanalysis of magnetogram recordings estimates Mw 7.7. The epicentre is a historical estimate.', sourceLinks: [{ label: 'Krüger, Kulikova & Landgraf (2018), Geophys. J. Int. 215, 1824–1840', url: 'https://doi.org/10.1093/gji/ggy377' }] }),
  mk('quake', 'eq-1889-chilik', '1889 Chilik earthquake', 'Чиликское землетрясение 1889 года', 43.2, 78.7, 'Almaty', 'C', '1889 жылғы Шелек жер сілкінісі', { year: 1889, date: '1889-07-11', magnitude: 7.9, magnitudeText: 'M 7.9–8.3', approx: true, trigger: 'Tectonic', note: 'One of the largest historical earthquakes in the northern Tien Shan. Older catalogues list about M 8.3; a 2018 reanalysis of magnetogram recordings estimates Mw 7.9. The epicentre is a historical estimate.', sourceLinks: [{ label: 'Krüger, Kulikova & Landgraf (2018), Geophys. J. Int. 215, 1824–1840', url: 'https://doi.org/10.1093/gji/ggy377' }] }),
  mk('quake', 'eq-1911-kebin', '1911 Kebin (Chon-Kemin) earthquake', 'Кеминское землетрясение 1911 года', 42.996, 77.367, 'Kazakhstan–Kyrgyzstan border', 'C', '1911 жылғы Кебін (Кемін) жер сілкінісі', { year: 1911, date: '1911-01-03', magnitude: 8.0, magnitudeText: 'M 7.8–8.2', approx: true, trigger: 'Tectonic', note: 'Published epicentres fall on either side of the Kazakhstan–Kyrgyzstan border; the point uses the 2015 relocation, and the surface ruptures run through the Chon-Kemin area. The earthquake caused heavy damage in Verny (now Almaty) and triggered large rockslides. The 2015 study of analogue seismograms gives Mw 8.0; other published estimates range from about 7.8 to 8.2. It struck early on 4 January local time (3 January UTC).', sourceLinks: [{ label: 'Kulikova & Krüger (2015), Geophys. J. Int. 201, 1891–1911', url: 'https://doi.org/10.1093/gji/ggv091' }, { label: 'Landslides and surface breaks of the 1911 Kemin earthquake', url: 'https://repository.geologyscience.ru/items/18b5c601-4a78-4c17-8d25-1750fdb19030' }] }),
  mk('landslide', 'ls-kaindy', 'Lake Kaindy landslide dam', 'Озеро Каинды (завальное)', 42.99, 78.47, 'Almaty', 'C', 'Қайыңды көлінің көшкін бөгеті', { approx: true, note: 'The lake is landslide-dammed. Published studies disagree about whether its dam formed in 1889 or 1911; the date is not assigned here.', sourceLinks: [{ label: 'Akkemik et al. (2022), Turkish J. Earth Sci.: tree rings support formation in 1911', url: 'https://doi.org/10.55730/1300-0985.1823' }, { label: 'Miramont et al. (2024): tree rings point to the 1889 Chilik earthquake', url: 'https://www.echosciences-paca.fr/uploads/attachment/attached_file/23346119/article_Kaindy_miramont_et_al_2024.pdf' }] }),
  mk('landslide', 'ls-zhasylkol', 'Zhasylkol landslide-dammed lakes', 'Завальные озёра Жасылколь', 45.2618, 80.6262, 'Jetisu', 'B', 'Жасылкөл көшкін көлдері', { approx: true, note: 'Two very large rockslides, probably set off by earthquakes, dammed the Aganakty valley: 120 million m³ at Lower Zhasylkol and 140 million m³ at Upper Zhasylkol, the largest lake of this kind in southeastern Kazakhstan. The study gives no age for them. The point marks the upper lake.', sourceLinks: [{ label: 'Medeu, Blagoveshchenskiy & Zhdanov (2018), Gravitational seismodislocations in mountainous regions of southeastern Kazakhstan, Geography and Natural Resources 1, 197–206 (in Russian)', url: 'https://sibran.ru/upload/iblock/706/7062403e545b07cf73c09fdf48732582.pdf' }] }),
  mk('mudflow', 'mf-1921-almaty', '1921 Almaty mudflow', 'Алма-Атинский сель 1921 года', 43.24, 76.95, 'Almaty city', 'B', '1921 жылғы Алматы селі', { year: 1921, date: '1921-07-08', trigger: 'Rain', approx: true, note: 'A mudflow set off by heavy rain ran down the Kishi Almaty valley into the city and killed about 500 people. The point is an approximate map location.', sourceLinks: [{ label: 'Rickenmann et al. (eds) (2024), Natural Debris Flows and Field Experiments in Kazakhstan, WSL Berichte 154', url: 'https://www.kazhydromet.kz/uploads/files/2050/file/6981a8ee0ac30natural-debris-flows-and-field-experiment-in-kazakhstan.pdf' }, { label: 'Almaty mudflow hazard assessment (2020)', url: 'https://doi.org/10.21467/abstracts.93.3' }, { label: 'Archival study of the 1921 disaster', url: 'https://bulletinofscience.kazatu.edu.kz/index.php/bulletinofscience/article/view/152' }] }),
  mk('mudflow', 'mf-1963-issyk', '1963 Issyk (Esik) lake outburst mudflow', 'Прорыв озера Иссык и сель 1963 года', 43.253, 77.485, 'Almaty', 'B', '1963 жылғы Есік көлі бұзылуынан болған сел', { year: 1963, date: '1963-07-07', trigger: 'Debris flow into a landslide-dammed lake', approx: true, note: 'A debris flow from the Zharsay valley entered Lake Issyk, whose natural landslide dam then failed. The point marks the lake, not the source of the flow.', sourceLinks: [{ label: 'Rickenmann et al. (eds) (2024), Natural Debris Flows and Field Experiments in Kazakhstan, WSL Berichte 154', url: 'https://www.kazhydromet.kz/uploads/files/2050/file/6981a8ee0ac30natural-debris-flows-and-field-experiment-in-kazakhstan.pdf' }] }),
  mk('mudflow', 'mf-1973-kishi-almaty', '1973 Kishi Almaty mudflow', 'Сель в долине Малой Алматинки 1973 года', 43.16, 77.06, 'Almaty city', 'B', '1973 жылғы Кіші Алматы селі', { year: 1973, date: '1973-07-15', trigger: 'Moraine-dammed lake outburst', approx: true, note: 'A moraine-dammed lake at the Tuyuksu glacier burst after hot weather. The Medeu dam held the resulting debris flow, about 3.8 million m³. The point marks the dam, not the lake.', sourceLinks: [{ label: 'Rickenmann et al. (eds) (2024), Natural Debris Flows and Field Experiments in Kazakhstan, WSL Berichte 154', url: 'https://www.kazhydromet.kz/uploads/files/2050/file/6981a8ee0ac30natural-debris-flows-and-field-experiment-in-kazakhstan.pdf' }, { label: 'Kazhydromet overview of mudflows', url: 'https://www.kazhydromet.kz/en/selevedenie-str/chto-takoe-sel' }, { label: 'Almaty mudflow hazard assessment (2020)', url: 'https://doi.org/10.21467/abstracts.93.3' }] }),
  mk('protection', 'mp-medeu', 'Medeu mudflow protection dam', 'Селезащитная плотина Медео', 43.157, 77.059, 'Almaty city', 'B', 'Медеу селден қорғау бөгеті', { note: 'A large mudflow-protection dam in Medeu Gorge, constructed between 1966 and 1972. The mapped point is approximate.', sourceLinks: [{ label: 'UNESCO tentative-list description of Medeu protection structures', url: 'https://whc.unesco.org/en/tentativelists/6914/' }] }),
];

import generated from './places.imported.json';
import { DOCUMENTED } from './events.documented';
export const PLACES: Place[] = [...CURATED, ...DOCUMENTED, ...(generated as unknown as Place[]).filter((p) => !CURATED.some((c) => c.id === p.id))];
export const REGIONS = Array.from(new Set(PLACES.map((p) => p.region))).sort();

export const nameOf = (p: Place, lang: Lang) => p.name[lang] || p.name.en;
export const regionOf = (region: string, lang: Lang) => localRegion(region, lang);
export const triggerOf = (trigger: string, lang: Lang) => t(lang, trigger);
export const noteOf = (id: string, fallback: string, lang: Lang) => t(lang, fallback);
export const detailText = (p: Place) =>
  [p.year ? String(p.year) : '', p.magnitudeText ?? (p.magnitude ? `M ${p.magnitude}` : '')].filter(Boolean).join(' · ');

export const SORTS = [
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
  { id: 'name', label: 'Name A–Z' },
] as const;
export type SortId = (typeof SORTS)[number]['id'];
export function sortPlaces(list: Place[], sort: SortId, lang: Lang): Place[] {
  const arr = [...list];
  if (sort === 'name') return arr.sort((a, b) => nameOf(a, lang).localeCompare(nameOf(b, lang), lang));
  const dir = sort === 'newest' ? -1 : 1;
  return arr.sort((a, b) => ((a.year ?? 0) - (b.year ?? 0)) * dir || nameOf(a, lang).localeCompare(nameOf(b, lang), lang));
}
export function placeProps(p: Place, lang: Lang) {
  return {
    id: p.id, type: p.type, typeLabel: TYPE_META[p.type].label, name: nameOf(p, lang), region: p.region,
    verification: p.verification, year: p.year ?? 0, magnitude: p.magnitude ?? 0, magnitudeText: p.magnitudeText ?? '', date: p.date ?? '', lat: p.lat, lon: p.lon, trigger: p.trigger ?? '',
    note: p.note ?? '', source: p.source, sourceLinks: p.sourceLinks ?? [], approx: p.approx ? 1 : 0,
    locationAccuracy: p.locationAccuracy ?? '', fatalities: p.fatalities ?? null, injuries: p.injuries ?? null, catalog: p.catalog ?? '',
    r: p.type === 'quake' ? 5 + ((p.magnitude ?? 6) - 6) * 3 : 7,
  };
}
export function placesToGeoJSON(places: Place[], lang: Lang): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: places.map((p) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [p.lon, p.lat] }, properties: placeProps(p, lang) })),
  };
}
