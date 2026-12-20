"""Check reachability on a small local OSM XML export, independent of the UI."""
from pathlib import Path
import argparse
import csv
import json
import sys
import xml.etree.ElementTree as ET

import networkx as nx


ROADS = {
    "motorway", "motorway_link", "trunk", "trunk_link", "primary", "primary_link",
    "secondary", "secondary_link", "tertiary", "tertiary_link", "unclassified",
    "residential", "service", "living_street",
}


def load(path):
    """Return a directed graph and the names of the road ways in the extract."""
    tree = ET.parse(path)
    root = tree.getroot()
    graph = nx.MultiDiGraph()
    nodes = {int(n.attrib["id"]) for n in root.iter("node")}
    names = {}
    for way in root.iter("way"):
        attrs = {el.attrib["k"]: el.attrib["v"] for el in way.iter("tag")}
        if attrs.get("highway") not in ROADS or attrs.get("area") == "yes":
            continue
        if any(attrs.get(k) in {"private", "no"} for k in ("motor_vehicle", "vehicle", "access")):
            continue
        refs = [int(n.attrib["ref"]) for n in way.iter("nd")]
        oneway = attrs.get("oneway")
        if oneway is None and (attrs.get("junction") == "roundabout" or attrs["highway"] == "motorway"):
            oneway = "yes"
        way_id = int(way.attrib["id"])
        for a, b in zip(refs, refs[1:]):
            if a not in nodes or b not in nodes:
                continue
            names[way_id] = attrs.get("name", "(unnamed)")
            if oneway not in {"-1", "reverse"}:
                graph.add_edge(a, b, key=way_id)
            if oneway not in {"yes", "1", "true"}:
                graph.add_edge(b, a, key=way_id)
    if not graph:
        raise ValueError("No supported roads found. Use an uncompressed local .osm XML export.")
    return graph, names


def reachable(graph, hospital, closed):
    # Reverse traversal finds the locations that can reach the hospital.
    view = nx.subgraph_view(graph, filter_edge=lambda a, b, way: way not in closed)
    return nx.ancestors(view, hospital) | {hospital}


def replay(graph, names, study):
    """One crew, user-specified way IDs in reopening order. No travel-time inference."""
    hospital, sites, repairs = study["hospital"], study["communities"], study["repairs"]
    if hospital not in graph or not sites:
        raise ValueError("Specify a road node for the hospital and at least one community.")
    base = reachable(graph, hospital, set())
    used = set()
    for site in sites:
        p, node = site["population"], site["node"]
        if node not in base or node in used or node == hospital or type(p) is not int or p <= 0:
            raise ValueError(f"Check access, unique road node and positive population for {site['name']}.")
        used.add(node)
    closed = {r["way"] for r in repairs}
    if len(closed) != len(repairs) or closed.difference(names):
        raise ValueError("Each repair must refer to a different way in the road graph.")
    if any(type(r["hours"]) is not int or r["hours"] < 1 for r in repairs):
        raise ValueError("Durations must be positive integer hours.")
    elapsed = loss = isolated = 0
    records = []
    for r in [None, *repairs]:
        if r:
            closed.remove(r["way"])
            elapsed += r["hours"]
            loss += isolated * r["hours"]
        connected = reachable(graph, hospital, closed)
        missing = [s for s in sites if s["node"] not in connected]
        isolated = sum(s["population"] for s in missing)
        records.append(dict(hour=elapsed, reopened_way=r["way"] if r else None,
                            isolated=isolated, isolated_sites=[s["name"] for s in missing],
                            cumulative_person_hours=loss))
    return records


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path, help="Small, trusted local .osm XML file")
    parser.add_argument("--study", type=Path, help="JSON with hospital, communities and ordered repairs")
    args = parser.parse_args()
    graph, names = load(args.file)
    if not args.study:
        writer = csv.writer(sys.stdout)
        writer.writerow(["way_id", "name", "from_node", "to_node"])
        for a, b, way in graph.edges(keys=True):
            writer.writerow([way, names[way], a, b])
        return
    records = replay(graph, names, json.loads(args.study.read_text(encoding="utf8")))
    print(json.dumps(records, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
