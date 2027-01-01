"""Writes src/lib/rainRoomTable.ts: for each of the 26 weeks from 1 April, the average water the trees need beyond rain, in mm,
over the ten seasons before the one it is for. Same weather point, evaporation formula and need (0.9 x reference evaporation,
full tree cover) as rota-unica-rd research/ready-sites-coldroom-water-2026-12-29/run.py, which tested the rule.
Run: python scripts/rain-room-table.py 2027   (public NASA POWER data, no key)"""
import datetime as D, json, sys, urllib.parse, urllib.request
from pathlib import Path
import numpy as np

season = int(sys.argv[1])
p = dict(parameters="T2M_MAX,T2M_MIN,RH2M,WS2M,ALLSKY_SFC_SW_DWN,PRECTOTCORR,PS", community="AG", latitude=38.02, longitude=-7.87,
         start=f"{season - 10}0301", end=f"{season - 1}1031", format="JSON")
q = json.load(urllib.request.urlopen("https://power.larc.nasa.gov/api/temporal/daily/point?" + urllib.parse.urlencode(p), timeout=180))["properties"]["parameter"]
days = sorted(q["T2M_MAX"])
hi, lo, rh, u, rs, rain, ps = (np.array([q[k][d] for d in days], float) for k in p["parameters"].split(","))
assert min(x.min() for x in (hi, lo, rh, u, rs, rain, ps)) > -90, "missing weather"
# FAO-56 Penman-Monteith, as in research/pump-with-the-price-2026-12-28/run.py
J = np.array([D.datetime.strptime(d, "%Y%m%d").timetuple().tm_yday for d in days]); f = np.radians(38.02); dr = 1 + .033 * np.cos(2 * np.pi * J / 365); dec = .409 * np.sin(2 * np.pi * J / 365 - 1.39); ws = np.arccos(-np.tan(f) * np.tan(dec))
ra = 24 * 60 / np.pi * .082 * dr * (ws * np.sin(f) * np.sin(dec) + np.cos(f) * np.cos(dec) * np.sin(ws)); e = lambda t: .6108 * np.exp(17.27 * t / (t + 237.3)); t = (hi + lo) / 2; es = (e(hi) + e(lo)) / 2; ea = e(t) * rh / 100
rn = .77 * rs - 4.903e-9 * ((hi + 273.16) ** 4 + (lo + 273.16) ** 4) / 2 * (.34 - .14 * np.sqrt(ea)) * (1.35 * np.minimum(1, rs / (.752 * ra)) - .35); d = 4098 * e(t) / (t + 237.3) ** 2; g = .000665 * ps
et0 = np.maximum(0, (.408 * d * rn + g * 900 / (t + 273) * u * (es - ea)) / (d + g * (1 + .34 * u)))
iso = [f"{x[:4]}-{x[4:6]}-{x[6:]}" for x in days]
need, wet = dict(zip(iso, .9 * et0)), dict(zip(iso, rain))
date = lambda y, i: (D.date(y, 4, 1) + D.timedelta(i)).isoformat()
weeks = [round(float(np.mean([max(0, sum(need[date(y, 7 * w + i)] - wet[date(y, 7 * w + i)] for i in range(7))) for y in range(season - 10, season)])), 1) for w in range(26)]
out = Path(__file__).resolve().parents[1] / "src" / "lib" / "rainRoomTable.ts"
out.write_text(f"""// Written by scripts/rain-room-table.py {season}: do not edit by hand. NASA POWER daily weather at 38.02, -7.87 (Beja),
// seasons {season - 10} to {season - 1}. For each week from 1 April: the average water the trees needed beyond rain, in mm.
export const RAIN_ROOM_SEASON = {season};
export const RAIN_ROOM_YEARS = '{season - 10} to {season - 1}';
export const WEEKLY_NEED_MM: number[] = {json.dumps(weeks)};
""", encoding="utf-8")
print(out, weeks)
