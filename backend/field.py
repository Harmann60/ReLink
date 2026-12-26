"""Minute-based dispatch for the classroom networks, independent of the reference solver."""
from functools import lru_cache
from itertools import permutations
from typing import Annotated, Literal

import networkx as nx
from pydantic import BaseModel, ConfigDict, Field

from .network import Scenario, MAX_CLOSED

TRIALS = 32
Index = Annotated[int, Field(ge=0, lt=14)]
Queue = Annotated[list[Index], Field(max_length=MAX_CLOSED)]


class FieldRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    network: str
    closed: Queue
    hours: list[Annotated[int, Field(ge=1, le=24)]] = Field(max_length=14)
    crews: int = Field(ge=1, le=3)
    depot: int = Field(ge=0)
    kits: int = Field(ge=1, le=3)
    shift: Literal[0, 8, 12]
    requires: list[Annotated[int, Field(ge=-1, lt=14)]] = Field(max_length=14)
    seed: int = Field(ge=0, le=999999)
    spread: Literal[0, 10, 25, 50]
    manual: Queue | None = None


def validate(graph, req):
    count = len(graph.roads)
    ids = set(req.closed)
    if (req.network != graph.id or req.depot >= len(graph.nodes) or req.kits > req.crews
            or len(req.hours) != count or len(req.requires) != count
            or len(ids) != len(req.closed) or any(i >= count for i in ids)):
        raise ValueError("Check the depot, closures, equipment and road settings.")
    if req.manual is not None and sorted(req.manual) != sorted(ids):
        raise ValueError("The manual order must list every closure exactly once.")
    for i, parent in enumerate(req.requires):
        if parent != -1 and (i not in ids or parent not in ids or parent == i):
            raise ValueError("Prerequisites must link different closed roads.")


def dispatcher(graph: Scenario, req: FieldRequest):
    """Cache routing and exposure by the exact open network during one study."""
    validate(graph, req)
    first_mask = sum(1 << i for i in req.closed)
    window = req.shift * 60

    @lru_cache(None)
    def paths(mask):
        g = nx.Graph()
        g.add_nodes_from(range(len(graph.nodes)))
        for i, r in enumerate(graph.roads):
            if not mask & (1 << i):
                g.add_edge(r.a, r.b, weight=r.minutes, road=i)
        return g, dict(nx.all_pairs_dijkstra_path_length(g))

    @lru_cache(None)
    def route(mask, origin, road):
        g, dist = paths(mask)
        r = graph.roads[road]
        ends = [v for v in (r.a, r.b) if v in dist[origin]]
        if not ends:
            return None
        target = min(ends, key=lambda v: dist[origin][v])
        node, via = origin, []
        while node != target:
            link, node = min((e["road"], v) for v, e in g[node].items()
                             if e["weight"] + dist[v][target] == dist[node][target])
            via.append(link)
        return dist[origin][target], target, via

    @lru_cache(None)
    def loss(mask):
        normal = paths(0)[1][0]
        actual = paths(mask)[1][0]
        isolated = sum(v.population for i, v in enumerate(graph.nodes) if i not in actual)
        detour = sum(graph.nodes[i].population * (t - normal[i]) for i, t in actual.items())
        return isolated, detour

    def simulate(priority, minutes):
        now = isolation = delay = drive = 0
        mask = first_mask
        pending = list(priority)
        locations = [req.depot] * req.crews
        active, jobs = [], []
        while mask:
            busy = set()
            for job in active:
                if job["end"] == now:
                    mask ^= 1 << job["road"]
                    locations[job["crew"]] = job["exit"]
                else:
                    busy.add(job["crew"])
            active = [job for job in active if job["end"] > now]
            if not mask:
                break
            reasons = []
            for i in pending.copy():
                if len(active) >= req.kits:
                    break
                parent = req.requires[i]
                if parent >= 0 and mask & (1 << parent):
                    reasons.append(dict(road=i, reason="prerequisite"))
                    continue
                choices = []
                for c, origin in enumerate(locations):
                    if c not in busy and (path := route(mask, origin, i)) is not None:
                        choices.append((path[0], c, path[1], path[2]))
                if not choices:
                    reasons.append(dict(road=i, reason="unreachable"))
                    continue
                travel, crew, entry, via = min(choices)
                end = now + travel + minutes[i]
                if window and end > now // 1440 * 1440 + window:
                    reasons.append(dict(road=i, reason="shift"))
                    continue
                r = graph.roads[i]
                job = dict(road=i, crew=crew, depart=now, origin=locations[crew], via=via,
                           entry=entry, exit=r.b if entry == r.a else r.a,
                           start=now+travel, end=end)
                active.append(job)
                jobs.append(job)
                pending.remove(i)
                busy.add(crew)
                drive += travel
            if active:
                event = min(j["end"] for j in active)
            elif window and now % 1440:
                event = (now // 1440 + 1) * 1440
            else:
                return dict(jobs=jobs, blocked=reasons, drive=drive,
                            isolation=None, delay=None, finish=None)
            people, extra = loss(mask)
            isolation += people * (event - now)
            delay += extra * (event - now)
            now = event
        return dict(jobs=jobs, blocked=[], drive=drive, isolation=isolation, delay=delay, finish=now)

    return simulate


def rank(plan):
    if plan["blocked"]:
        return (1, len(plan["blocked"]))
    return (0, plan["isolation"], plan["delay"], plan["finish"], plan["drive"])


def study(graph: Scenario, req: FieldRequest, original):
    simulate = dispatcher(graph, req)
    ids = sorted(req.closed)
    base = [h * 60 for h in req.hours]
    priority = min(permutations(ids), key=lambda q: rank(simulate(q, base)))
    orders = [list(priority), list(original), sorted(ids, key=lambda i: (base[i], i))]
    if req.manual is not None:
        orders.append(req.manual)
    plans = [dict(priority=q, **simulate(q, base)) for q in orders]
    # Same integer generator and half-up minute rounding as in the browser.
    trials = []
    state = req.seed
    for _ in range(TRIALS):
        minutes = base.copy()
        for i in ids:
            state = (1664525 * state + 1013904223) % (1 << 32)
            pct = 100 - req.spread + state % (2 * req.spread + 1)
            minutes[i] = (base[i] * pct + 50) // 100
        results = [simulate(q, minutes) for q in orders]
        trials.append(dict(minutes=minutes, scores=[
            [r["isolation"], r["delay"], r["finish"], r["drive"]] if not r["blocked"] else None
            for r in results]))
    return dict(plans=plans, trials=trials)
