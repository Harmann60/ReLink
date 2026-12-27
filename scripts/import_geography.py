"""Normalize trusted local OSM XML extracts for portable, offline road audits."""
import argparse
import gzip
import json
import xml.etree.ElementTree as ET
from hashlib import sha256
from pathlib import Path
from backend.osm_pilot import ROADS

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data/geo"
# Bounds are west, south, east, north. Split Pune below the Map API node limit.
BOXES = {
    "kalpa": ["78.245,31.513,78.294,31.553"],
    "pune": ["73.836,18.507,73.864,18.523", "73.836,18.523,73.864,18.539",
             "73.864,18.507,73.89,18.539"],
}
APPROACH = {
    "pune": dict(site=772571829, road=9958894178, gate=11009826933, accessWay=1086909606),
    "kalpa": dict(site=6990600592, road=762006442, gate=None, accessWay=None),
}
# Preserve the seven demand origins as road sample points, separate from place centroids.
ORIGINS = {
    "kalpa": [762006123, 2139585590, 781199697, 762006024, 299637131, 2139585589, 762006148],
    "pune": [2171089231, 2383922233, 2192941257, 2864314879, 2212989823, 789693354, 11993691211],
}
KEYS = {"highway", "oneway", "junction", "access", "area", "motor_vehicle", "motorcar",
        "vehicle", "barrier", "name", "amenity", "service", "oneway:motor_vehicle",
        "access:conditional", "motor_vehicle:conditional", "oneway:conditional"}


def normalize(folder, region, date):
    nodes, ways, turns = {}, {}, {}
    sources = []
    for i, box in enumerate(BOXES[region]):
        raw = (folder / f"{region}-{i}.osm").read_bytes()
        sources.append(dict(url="https://api.openstreetmap.org/api/0.6/map?bbox="+box,
                            sha256=sha256(raw).hexdigest()))
        root = ET.fromstring(raw)
        attrs = root.find('bounds').attrib
        if [float(attrs[k]) for k in ('minlon','minlat','maxlon','maxlat')] != list(map(float, box.split(','))):
            raise ValueError("Unexpected OSM bounds")
        for e in root:
            if e.tag not in ("node", "way", "relation"):
                continue
            k = int(e.attrib['id'])
            tags = {v.attrib["k"]: v.attrib["v"] for v in e.findall("tag")}
            attrs = {key: value for key, value in tags.items() if key in KEYS}
            if e.tag == "node":
                point = (float(e.attrib["lat"]), float(e.attrib["lon"]), attrs)
                if k in nodes and nodes[k] != point:
                    raise ValueError(f"Inconsistent node {k}")
                nodes[k] = point
            elif e.tag == "way" and tags.get("highway") in ROADS:
                refs = [int(v.attrib["ref"]) for v in e.findall("nd")]
                if k in ways and ways[k] != (refs, attrs):
                    raise ValueError(f"Inconsistent way {k}")
                ways[k] = (refs, attrs)
            elif e.tag == "relation" and tags.get("type") == "restriction":
                turns[k] = (tags.get("restriction:motorcar", tags.get("restriction", "")),
                            [[m.attrib["role"], m.attrib["type"], int(m.attrib["ref"])]
                             for m in e.findall("member")], tags.get("except", ""))
    needed = {v for refs, _ in ways.values() for v in refs} | {APPROACH[region]['site']}
    boxes = [list(map(float, b.split(','))) for b in BOXES[region]]
    bounds = [f(b[i] for b in boxes) for i, f in enumerate([min,min,max,max])]
    return dict(date=date, sources=sources, bounds=bounds, origins=ORIGINS[region],
                hospital=APPROACH[region], nodes=[[v, *nodes[v]] for v in sorted(needed)],
                ways=[[v, *ways[v]] for v in sorted(ways)], turns=[[v, *turns[v]] for v in sorted(turns)])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--date", required=True, help="Actual XML retrieval date, YYYY-MM-DD")
    args = parser.parse_args()
    for key in BOXES:
        data = normalize(args.folder, key, args.date)
        encoded = json.dumps(data, separators=(",", ":"), ensure_ascii=False).encode()
        (DATA / f"{key}.json.gz").write_bytes(gzip.compress(encoded, mtime=0))
        print(key, len(data["nodes"]), len(data["ways"]), len(data["turns"]))
        points = {i: (lat, lon) for i, lat, lon, _ in data['nodes']}
        print("https://router.project-osrm.org/table/v1/driving/" +
              ";".join(f"{points[i][1]:.7f},{points[i][0]:.7f}" for i in
                       [data["hospital"]["road"], *data['origins']]) + "?annotations=duration,distance")


if __name__ == "__main__":
    main()
