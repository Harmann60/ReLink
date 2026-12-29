"""Independent, minute-resolution check of the one-machine Kalpa snow fixture."""
import csv
from itertools import permutations
from pathlib import Path
import networkx as nx

# Transcribed from the documented classroom network. No ReLink scoring routines.
LINKS = [(0, 1, 13), (0, 2, 2), (0, 3, 11), (1, 4, 9),
         (1, 5, 8), (2, 6, 4), (2, 7, 7)]
WORK = {0: 180, 3: 240, 4: 120, 6: 180}
PEOPLE = [0, 410, 630, 850, 2200, 760, 1100, 3400]


def schedule(order, level=4):
    """0 immediate, 1 open approach, 2 travel, 3 inspections, 4 rest."""
    graph = nx.Graph()
    graph.add_nodes_from(range(len(PEOPLE)))
    for i, (a, b, minutes) in enumerate(LINKS):
        if i not in WORK:
            graph.add_edge(a, b, weight=minutes)
    remaining = list(order)
    waits = [0] * len(PEOPLE)
    minute = location = 0
    events = []
    while remaining:
        distances = nx.single_source_dijkstra_path_length(graph, location)
        for job in remaining:
            a, b, _ = LINKS[job]
            if not level or a in distances or b in distances:
                break
        else:
            raise ValueError("Unreachable repair")
        enter = min([a, b], key=lambda x: distances.get(x, float("inf")))
        drive = distances[enter] if level >= 2 else 0
        left = drive + WORK[job] + (10 if level >= 3 else 0)
        disconnected = set(graph) - nx.node_connected_component(graph, 0)
        while left:
            for point in disconnected:
                waits[point] += 1
            if level < 4 or minute % 600 < 480:
                left -= 1
            minute += 1
        events.append((job, minute))
        location = b if enter == a else a
        graph.add_edge(a, b, weight=LINKS[job][2])
        remaining.remove(job)
    total = sum(n * w for n, w in zip(PEOPLE, waits))
    return total, waits[5], minute, events, waits


def check():
    with (Path(__file__).parents[1] / "docs/operations-results.csv").open() as file:
        rows = list(csv.DictReader(file))
    schedules = [schedule(order) for order in permutations(WORK)]
    introductory = min(schedule(order, 0) for order in permutations(WORK))
    assert introductory[:3] == (2626800, 720, 720)
    for policy, result in [("Least isolation", min(schedules)),
                           ("Emergency first", min(schedules, key=lambda s: (s[1], s[0])))]:
        row = next(r for r in rows if r["policy"] == policy and r["region"] == "Kalpa" and r["case"] == "default")
        assert abs(float(row["isolation_ph"])*60 - result[0]) < .031
        assert int(row["urgent_min"]) == result[1] and int(row["end_min"]) == result[2]
        print(policy, result)
    return [schedule([6, 0, 3, 4], i)[:3] for i in range(5)]


if __name__ == "__main__":
    print(check())
