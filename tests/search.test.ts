import { describe, expect, it } from 'vitest';
import { searchPlaces } from '@/lib/place';
import { SOURCES } from '@/lib/sources';
import type { Lang } from '@/lib/types';
import { load } from './helpers';

const cities = load('kz-cities');
const regions = load('kz-adm1');
const first = (q: string, lang: Lang) => searchPlaces(q, cities, regions, lang)[0];

describe('place search', () => {
  it.each<[string, Lang, string]>([
    ['Aktau', 'en', 'Aktau'], ['Мангышлак', 'ru', 'Актау (Мангышлак)'], ['Kapchagay', 'en', 'Qonaev (Kapchagay)'], ['Zyryanovsk', 'en', 'Altai (Zyryanovsk)'],
    ['Қостанай', 'kk', 'Қостанай'], ['Новый Узень', 'ru', 'Жанаозен (Новый Узень)'], ['Алматы', 'ru', 'Алматы'],
  ])('finds %s in %s', (query, lang, expected) => {
    expect(first(query, lang)?.name).toBe(expected);
  });

  it.each<[string, Lang]>([['Jetisu', 'en'], ['Жетысуская', 'ru'], ['Ұлытау', 'kk'], ['Ulytau', 'en'], ['Абайская', 'ru']])('finds the new region %s in %s', (query, lang) => {
    expect(searchPlaces(query, cities, regions, lang).some((h) => h.kind === 'region')).toBe(true);
  });

  it('returns nothing for one letter or an unknown place', () => {
    expect(searchPlaces('A', cities, regions, 'en')).toEqual([]);
    expect(searchPlaces('Atlantis', cities, regions, 'en')).toEqual([]);
  });
});

it('every data source has a name, a use and a description', () => {
  for (const s of SOURCES) for (const v of [s.name, s.use, s.how]) expect(v.trim()).not.toBe('');
});
