#!/usr/bin/env python3
"""
Builds public/data/kz-adm1.geojson: the 17 regions and 3 cities of national status, as they have stood since June 2022.

  pip install "shapely>=2.1"
  python3 scripts/build-regions.py            then run scripts/build-data.py, which reads the result

Source: OpenStreetMap administrative relations (© OpenStreetMap contributors, ODbL), read through Nominatim.
The outlines are fitted to public/data/kz-border.geojson so that together they cover the country with no gaps or overlaps.
"""
import json, os, urllib.request
import shapely
from shapely.geometry import shape, mapping, MultiPolygon, Polygon
from shapely.ops import unary_union

# OSM relation: (name used in the atlas, ISO 3166-2). Cities come first, so they are cut out of the region around them.
REGIONS = {
    2465058: ('Almaty city', 'KZ-75'), 3087155: ('Astana city', 'KZ-71'), 3389772: ('Shymkent city', 'KZ-79'),
    14243026: ('Abai', 'KZ-10'), 14312169: ('Jetisu', 'KZ-33'), 14312737: ('Ulytau', 'KZ-62'),
    215743: ('Akmola', 'KZ-11'), 215683: ('Aktobe', 'KZ-15'), 215718: ('Almaty', 'KZ-19'), 214834: ('Atyrau', 'KZ-23'),
    215441: ('West Kazakhstan', 'KZ-27'), 215722: ('Jambyl', 'KZ-31'), 215776: ('Karaganda', 'KZ-35'), 1288730: ('Kostanay', 'KZ-39'),
    215727: ('Kyzylorda', 'KZ-43'), 215686: ('Mangystau', 'KZ-47'), 215772: ('Pavlodar', 'KZ-55'), 215760: ('North Kazakhstan', 'KZ-59'),
    215739: ('Turkistan', 'KZ-61'), 215699: ('East Kazakhstan', 'KZ-63'),
}
CACHE = os.path.join(os.environ.get('CACHE_DIR', '.cache'), 'osm-regions.json')
OUT = 'public/data/kz-adm1.geojson'

if not os.path.exists(CACHE):
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    ids = ','.join(f'R{i}' for i in REGIONS)
    url = f'https://nominatim.openstreetmap.org/lookup?osm_ids={ids}&format=json&polygon_geojson=1&polygon_threshold=0.003'
    req = urllib.request.Request(url, headers={'User-Agent': 'kz-region-builder'})
    open(CACHE, 'wb').write(urllib.request.urlopen(req, timeout=60).read())

def polys(g):
    """Only the areas of a geometry: clipping can leave stray lines and points."""
    if isinstance(g, Polygon): return [g]
    return [p for x in getattr(g, 'geoms', []) for p in polys(x)]
area = lambda g: MultiPolygon([p for p in polys(g) if not p.is_empty])

raw = {r['osm_id']: shape(r['geojson']).buffer(0) for r in json.load(open(CACHE))}
missing = set(REGIONS) - set(raw)
assert not missing, f'missing relations {missing}'
border = shape(json.load(open('public/data/kz-border.geojson'))['features'][0]['geometry']).buffer(0)

parts, used = {}, Polygon()
for osm_id, (name, _) in REGIONS.items():
    parts[name] = area(raw[osm_id].intersection(border).difference(used))
    used = unary_union([used, parts[name]])
gaps = polys(border.difference(used))
print(f'overlap or gap left to share out: {sum(g.area for g in gaps) / border.area:.4%} of the country, {len(gaps)} pieces')
extra = {n: [] for n in parts}
for g in gaps:  # each sliver goes to the region it touches most
    ring = g.buffer(1e-6)
    extra[max(parts, key=lambda n: (parts[n].intersection(ring).area, -parts[n].distance(g)))].append(g)
names = list(parts)
geoms = [area(unary_union([parts[n], *extra[n]])) for n in names]
geoms = shapely.coverage_simplify(shapely.set_precision(geoms, 1e-4), 0.006, simplify_boundary=False)
crumb = 1e-5  # drop specks under about 0.1 km²
geoms = [MultiPolygon([p for p in polys(g) if p.area > crumb]) for g in geoms]

iso = {n: i for n, i in REGIONS.values()}
feats = []
for n, g in zip(names, geoms):
    g = g.geoms[0] if len(g.geoms) == 1 else g
    assert g.is_valid, n
    feats.append({'type': 'Feature', 'properties': {'shapeName': n, 'iso': iso[n]}, 'geometry': mapping(shapely.set_precision(g, 1e-4))})
feats.sort(key=lambda f: f['properties']['shapeName'])
json.dump({'type': 'FeatureCollection', 'features': feats}, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
total = sum(shape(f['geometry']).area for f in feats)
print(f'{OUT}: {len(feats)} regions, {os.path.getsize(OUT) / 1024:.0f} KB, area {total / border.area:.5f} of the border')
