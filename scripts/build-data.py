#!/usr/bin/env python3
"""
Builds the hazard datasets in public/data from open sources (run once; outputs are committed).

  pip install shapely
  python3 scripts/build-data.py

Sources
  GEM Global Active Faults database (GAF-DB), harmonized   https://github.com/GEMScienceTools/gem-global-active-faults
  City positions, names and populations                    scripts/cities.json (sources named in the file)

Outputs
  public/data/kz-faults.geojson    fault and fold traces within 150 km of Kazakhstan, with slip type and rate
  public/data/kz-context.geojson   Kazakhstan buffered by 100 km (used to keep nearby earthquakes)
  public/data/kz-cities.geojson    cities in Kazakhstan with population and distance to the nearest mapped active fault
"""
import json, math, os, re, urllib.request, warnings
warnings.filterwarnings('ignore')
from shapely.geometry import Point, shape, mapping
from shapely.ops import transform, unary_union
from shapely.prepared import prep

CACHE = os.environ.get('CACHE_DIR', '.cache')  # downloads are kept here between runs
GEM = 'https://raw.githubusercontent.com/GEMScienceTools/gem-global-active-faults/master/geojson/gem_active_faults_harmonized.geojson'

def get(path, url):
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path) or '.', exist_ok=True)
        print('downloading', url); urllib.request.urlretrieve(url, path)
    return json.load(open(path))

def rnd(g, p=4):
    try:
        from shapely import set_precision
        return set_precision(g, 10 ** -p)
    except Exception:
        return g

def write(path, feats):
    json.dump({'type': 'FeatureCollection', 'features': feats}, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f'{path}: {len(feats)} features, {os.path.getsize(path)/1024:.0f} KB')

kz = shape(json.load(open('public/data/kz-border.geojson'))['features'][0]['geometry'])
adm1 = [(f['properties']['shapeName'], shape(f['geometry'])) for f in json.load(open('public/data/kz-adm1.geojson'))['features']]

# ---- distances in kilometres ----
# A degree of longitude is about 85 km in the south of Kazakhstan and 63 km in the north, so distances are never
# measured in degrees. Shapes are projected to an azimuthal equidistant plane (km) first.
R_KM = 6371.0088
def aeqd(lon0, lat0):
    p0, l0 = math.radians(lat0), math.radians(lon0)
    def fwd(x, y):
        p, l = math.radians(y), math.radians(x) - l0
        c = math.acos(max(-1, min(1, math.sin(p0) * math.sin(p) + math.cos(p0) * math.cos(p) * math.cos(l))))
        k = R_KM * (c / math.sin(c) if c > 1e-12 else 1)
        return k * math.cos(p) * math.sin(l), k * (math.cos(p0) * math.sin(p) - math.sin(p0) * math.cos(p) * math.cos(l))
    def inv(x, y):
        rho = math.hypot(x, y)
        if rho < 1e-9: return lon0, lat0
        c = rho / R_KM
        return (math.degrees(l0 + math.atan2(x * math.sin(c), rho * math.cos(p0) * math.cos(c) - y * math.sin(p0) * math.sin(c))),
                math.degrees(math.asin(math.cos(c) * math.sin(p0) + y * math.sin(c) * math.cos(p0) / rho)))
    many = lambda f: lambda xs, ys, *_: tuple(zip(*(f(x, y) for x, y in zip(xs, ys))))
    return (lambda g: transform(many(fwd), g)), (lambda g: transform(many(inv), g))
to_km, to_deg = aeqd(67, 48)  # centred on Kazakhstan: scale error under 1 % at the border
kz_km = to_km(kz.segmentize(0.1))
around = lambda km: to_deg(kz_km.buffer(km).simplify(0.5))

# ---- context buffer ----
ctx = around(100)
write('public/data/kz-context.geojson', [{'type': 'Feature', 'properties': {}, 'geometry': mapping(rnd(ctx, 3))}])

# ---- faults ----
def tup(v):
    """GEM stores values as '(best,min,max)'. Returns (best, min, max) as floats or None."""
    if not v: return (None, None, None)
    parts = v.strip('()').split(',')
    out = []
    for p in (parts + ['', '', ''])[:3]:
        try: out.append(float(p))
        except ValueError: out.append(None)
    return tuple(out)

SLIP = {'Reverse': 'Reverse (thrust)', 'Dextral': 'Strike-slip, right-lateral', 'Sinistral': 'Strike-slip, left-lateral',
        'Normal': 'Normal', 'Dextral-Reverse': 'Right-lateral reverse', 'Sinistral-Reverse': 'Left-lateral reverse',
        'Dextral-Normal': 'Right-lateral normal', 'Sinistral-Normal': 'Left-lateral normal', 'Anticline': 'Anticline (fold)', 'Syncline': 'Syncline (fold)'}
near = around(150); near_p = prep(near); kz_p = prep(kz)
gem = get(f'{CACHE}/gem_faults.geojson', GEM)
faults = []
for f in gem['features']:
    if not f['geometry']: continue
    g = shape(f['geometry'])
    if not near_p.intersects(g): continue
    p = f['properties']; st = p.get('slip_type') or ''
    rate = tup(p.get('net_slip_rate')); dip = tup(p.get('average_dip')); up = tup(p.get('upper_seis_depth')); lo = tup(p.get('lower_seis_depth'))
    inside = kz_p.intersects(g)
    g = g.intersection(near)
    if g.is_empty: continue
    props = {'id': f"{p.get('catalog_name','GEM')}-{p.get('catalog_id','')}", 'catalog': p.get('catalog_name') or '', 'kind': 'fold' if st in ('Anticline', 'Syncline') else 'fault',
             'slip': st or 'Unknown', 'slipLabel': SLIP.get(st, st or 'Unknown'), 'inside': bool(inside)}
    if rate[0] is not None: props['rate'] = rate[0]
    if rate[1] is not None and rate[2] is not None: props['rateRange'] = f'{rate[1]}–{rate[2]}'
    if dip[0] is not None: props['dip'] = dip[0]
    if up[0] is not None: props['upperDepth'] = up[0]
    if lo[0] is not None: props['lowerDepth'] = lo[0]
    if p.get('epistemic_quality'): props['quality'] = p['epistemic_quality']
    faults.append({'type': 'Feature', 'properties': props, 'geometry': mapping(rnd(g.simplify(0.003, preserve_topology=True)))})
write('public/data/kz-faults.geojson', faults)
fault_geoms = unary_union([shape(f['geometry']) for f in faults if f['properties']['kind'] == 'fault'])

# ---- cities ----
def fault_km(pt):
    to_km, _ = aeqd(pt.x, pt.y)  # centred on the city, so distances from it are exact
    return to_km(fault_geoms).distance(to_km(pt))
fault_geoms = fault_geoms.segmentize(0.05)
cities = []
for name, c in json.load(open('scripts/cities.json'))['places'].items():
    pt = Point(c['lon'], c['lat'])
    assert kz.contains(pt), f'{name} is outside the border'
    reg = next((n for n, g in adm1 if n.endswith(' city') and g.contains(pt)), None) or next(n for n, g in adm1 if g.contains(pt))
    props = {'name': name, 'pop': c['pop'], 'region': reg, 'faultKm': round(fault_km(pt), 1)}
    if c.get('popYear'): props['popYear'] = c['popYear']
    cities.append({'type': 'Feature', 'geometry': {'type': 'Point', 'coordinates': [c['lon'], c['lat']]}, 'properties': props})
cities.sort(key=lambda c: -c['properties']['pop'])
write('public/data/kz-cities.geojson', cities)
print('nearest-fault top 8:', [(c['properties']['name'], c['properties']['faultKm']) for c in sorted(cities, key=lambda c: c['properties']['faultKm'])[:8]])
