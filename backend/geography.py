"""Directed, length-based road checks for the two frozen ReLink extracts."""
import heapq
import math
from collections import defaultdict
from itertools import pairwise


def metres(a, b):
    lat, lon = map(math.radians, a)
    other, east = map(math.radians, b)
    h = math.sin((other-lat)/2)**2 + math.cos(lat)*math.cos(other)*math.sin((east-lon)/2)**2
    return 12742000 * math.asin(math.sqrt(min(1, h)))


def permitted(tags):
    # Conservative even when a specific exception would override a general ban.
    if tags.get('area') == 'yes' or any(k.endswith(':conditional') for k in tags):
        return False
    keys = ('motorcar', 'motor_vehicle', 'vehicle', 'access')
    if any(tags[k] not in {'yes', 'permissive', 'designated'} for k in keys if k in tags):
        return False
    return 'barrier' not in tags or any(tags.get(k) == 'yes' for k in keys)


def directions(tags):
    default = 'yes' if tags.get('junction') == 'roundabout' or tags['highway'] == 'motorway' else 'no'
    value = tags.get('oneway:motor_vehicle', tags.get('oneway', default))
    if value in ('no', 'false', '0'):
        return True, True
    return value in ('yes', 'true', '1'), value in ('-1', 'reverse')


class Roads:
    def __init__(self, data):
        self.points = {i: [y, x] for i, y, x, _ in data['nodes']}
        self.tags = {i: t for i, _, _, t in data['nodes']}
        w, s, e, n = data['bounds']
        allowed = {i for i, y, x, tags in data['nodes'] if w <= x <= e and s <= y <= n and permitted(tags)}
        self.edges = defaultdict(list)
        self.links = set()
        ways, vertices = set(), set()
        arcs = 0
        for way, nodes, tags in data['ways']:
            if not permitted(tags):
                continue
            forward, backward = directions(tags)
            for a, b in pairwise(nodes):
                if a == b or a not in allowed or b not in allowed or not (forward or backward):
                    continue
                ways.add(way)
                vertices.update([a, b])
                length = metres(self.points[a], self.points[b])
                for u, v, ok in [(a, b, forward), (b, a, backward)]:
                    if ok:
                        self.edges[u].append((v, way, length))
                        self.links.add((u, v))
                        arcs += 1
        self.forbidden, self.at_node, self.prefixes = set(), set(), set()
        ignored = []
        for number, rule, members, exceptions in data['turns']:
            start = [i for role, kind, i in members if role == 'from' and kind == 'way']
            end = [i for role, kind, i in members if role == 'to' and kind == 'way']
            via = [(kind, i) for role, kind, i in members if role == 'via']
            chain = (*start, *(i for kind, i in via if kind == 'way'), *end)
            if (not rule.startswith('no_') or exceptions or len(start) != 1 or len(end) != 1
                    or not via or not ways.issuperset(chain)):
                ignored.append(number)
                continue
            if len(via) == 1 and via[0][0] == 'node' and via[0][1] in vertices:
                self.at_node.add((start[0], via[0][1], end[0]))
            elif all(kind == 'way' for kind, _ in via):
                self.forbidden.add(chain)
            else:
                ignored.append(number)
                continue
            self.prefixes.update(chain[:i] for i in range(1, len(chain)))
        self.stats = dict(nodes=len(vertices), ways=len(ways), arcs=arcs,
                          turns=len(data['turns'])-len(ignored), skippedTurns=ignored)

    def advance(self, history, node, way):
        if history and (history[-1], node, way) in self.at_node:
            return None
        if history and history[-1] == way:
            return history
        # Retain only way sequences that could still complete a prohibited turn.
        suffix = history + (way,)
        while suffix:
            if suffix in self.forbidden:
                return None
            if suffix in self.prefixes:
                return suffix
            suffix = suffix[1:]
        return ()

    def route(self, origin, goal, blocked=None, *, closures=()):
        """A* over incoming edges and turn histories. Close each segment in both directions."""
        cuts = {edge for a, b in closures for edge in ((a, b), (b, a))}
        if blocked is not None:
            cuts.update((blocked, blocked[::-1]))
        start = (origin, -1, ())
        queue = [(0, 0, start)]
        costs, parents = {start: 0}, {}
        while queue:
            _, cost, state = heapq.heappop(queue)
            u, prev, history = state
            if cost > costs[state]:
                continue
            if u == goal:
                steps = []
                while state != start:
                    parent, way = parents[state]
                    steps.append((parent[0], state[0], way, costs[state]-costs[parent]))
                    state = parent
                return steps[::-1]
            for v, way, length in self.edges.get(u, ()):
                if v == prev or (u, v) in cuts:
                    continue
                updated = self.advance(history, u, way)
                if updated is None:
                    continue
                next_state = (v, u, updated)
                distance = cost + length
                if distance >= costs.get(next_state, math.inf):
                    continue
                costs[next_state] = distance
                parents[next_state] = (state, way)
                estimate = metres(self.points[v], self.points[goal])
                heapq.heappush(queue, (distance+estimate, distance, next_state))
        return None


def route_length(path):
    return round(sum(step[3] for step in path)) if path is not None else None


def sample_segment(path, percent):
    target = sum(step[3] for step in path) * percent/100
    for step in path:
        target -= step[3]
        if target <= 0:
            return step
    raise ValueError('Invalid closure position')


def population(grid, dx, dy, origins, radius=400):
    """Sum whole cells by centre. A cell in overlapping circles goes to its nearest origin."""
    totals = [0.0] * len(origins)
    counts = [0] * len(origins)
    covered = [0] * len(origins)
    for row, cells in enumerate(grid['cells']):
        for col, value in enumerate(cells):
            centre = [grid['north']-(row+.5)*dy, grid['west']+(col+.5)*dx]
            distance, idx = min((metres(centre, p), i) for i, p in enumerate(origins))
            if distance <= radius:
                counts[idx] += 1
                if value is not None:
                    covered[idx] += 1
                    totals[idx] += value
    if not all(covered):
        raise ValueError("An origin has no usable population cells")
    return [dict(population=round(value), covered=n, cells=total)
            for value, n, total in zip(totals, covered, counts)]
