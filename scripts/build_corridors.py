"""Reduce trusted local OSM map extracts into reproducible teaching networks.

Usage from repository root: python -m scripts.build_corridors /path/to/osm
Use the OSM map API bounds below and lowercase filenames such as nako.osm.
Changes to OSM can affect the result. The output is the frozen input to the solver.
"""
from itertools import pairwise
import json
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

import networkx as nx

from backend.geography import directions, metres, permitted

AREAS = {
    "Nako": (1428784720, "78.614,31.873,78.636,31.892"),
    "Chitkul": (833673682, "78.417,31.344,78.447,31.362"),
    "Sangla": (5934723103, "78.244,31.412,78.283,31.441"),
    "Pooh": (1428681743, "78.572,31.749,78.612,31.781"),
}
TYPES = "trunk primary secondary tertiary unclassified residential service".split()


def tags(elem):
    return {t.get("k"): t.get("v") for t in elem.findall("tag")}


def scenery(xml, bounds):
    """Context only. No inferred intersections or road access from land cover."""
    west, south, east, north = map(float, bounds.split(","))
    nodes = {e.get("id"): [float(e.get("lat")), float(e.get("lon"))] for e in xml.findall("node")}
    features = {}
    for way in xml.findall("way"):
        t = tags(way)
        key = "building" if "building" in t else t.get("natural") or t.get("landuse") or t.get("waterway")
        if key not in ("building", "water", "orchard", "wood", "farmland", "stream", "river", "canal"):
            continue
        path = [nodes[nd.get("ref")] for nd in way.findall("nd")]
        if key not in ("stream", "river", "canal") and path[0] != path[-1]:
            continue
        # Only draw continuous visible sections of long waterways.
        segments = [[]]
        for y, x in path:
            if key in ("stream", "river", "canal") and not (west <= x <= east and south <= y <= north):
                if segments[-1]:
                    segments.append([])
            else:
                segments[-1].append([round(y, 6), round(x, 6)])
        for segment in segments:
            if 1 < len(segment) < 500:
                features.setdefault(key, []).append(segment)
    return features


def collect(xml, name, place, bounds):
    west, south, east, north = map(float, bounds.split(","))
    points, edges = {}, nx.Graph()
    for node in xml.findall("node"):
        lat, lon = float(node.get("lat")), float(node.get("lon"))
        key = int(node.get("id"))
        if west <= lon <= east and south <= lat <= north and permitted(tags(node)):
            points[key] = [lat, lon]
        if key == place and tags(node).get("name") != name:
            raise ValueError(f"Place name mismatch for {place}")
    for way in xml.findall("way"):
        t = tags(way)
        if t.get("highway") not in TYPES or not permitted(t) or not all(directions(t)):
            continue
        meta = {k: t[k] for k in ("highway", "surface", "bridge", "tunnel", "name") if k in t}
        for a, b in pairwise(int(n.get("ref")) for n in way.findall("nd")):
            if a != b and a in points and b in points:
                edges.add_edge(a, b, weight=metres(points[a], points[b]), way=int(way.get("id")), **meta)
    # Pick the closest substantial connected component. The anchor is a model site.
    root = min((v for group in nx.connected_components(edges) if len(group) >= 20 for v in group),
               key=lambda v: (metres(points[v], points[place]), v))
    graph = edges.subgraph(nx.node_connected_component(edges, root))
    spread = [root]
    for _ in range(5):
        distances = nx.multi_source_dijkstra_path_length(graph, spread)
        spread.append(max(distances, key=lambda v: (distances[v], v)))
    # Preserve loops on the selected routes. Hide intermediate shape points only.
    chosen = nx.Graph()
    for a in spread:
        for b in spread:
            nx.add_path(chosen, nx.shortest_path(graph, a, b, weight="weight"))
    stops = spread + sorted(v for v in chosen if chosen.degree(v) != 2 and v not in spread)
    roads, seen, sources = [], set(), {}
    for a in stops:
        for b in sorted(chosen[a]):
            if (a, b) in seen:
                continue
            path = [a, b]
            while path[-1] not in stops:
                path.append(next(v for v in chosen[path[-1]] if v != path[-2]))
            ids = []
            for u, v in pairwise(path):
                seen.update([(u, v), (v, u)])
                meta = dict(graph[u][v])
                key = meta.pop("way")
                del meta["weight"]
                sources[key] = meta
                if not ids or key != ids[-1]:
                    ids.append(key)
            roads.append(dict(a=stops.index(a), b=stops.index(path[-1]), ways=ids,
                              line=[points[u] for u in path]))
    if len(roads) > 18 or len(seen) != 2 * chosen.number_of_edges():
        raise ValueError("Review the reduction before publishing")
    return dict(name=name, place=place, scenery=scenery(xml, bounds), nodes=stops, roads=roads, sources=sources,
                context=[[points[a], points[b]] for a, b in graph.edges if (a, b) not in seen],
                url=f"https://api.openstreetmap.org/api/0.6/map?bbox={bounds}")


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    data = [collect(ET.parse(folder / (name.lower() + ".osm")), name, *args)
            for name, args in AREAS.items()]
    for region in data:
        print(region["name"], len(region["nodes"]), len(region["roads"]), len(region["context"]))
    Path("frontend/src/ops/areas.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
