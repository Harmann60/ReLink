"""Local web server and reference calculation for dispatch orders."""
from pathlib import Path
import heapq
import json
from functools import lru_cache
from typing import Annotated

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, RedirectResponse
from pydantic import BaseModel, ConfigDict, Field

from .ballots import router as polls
from .field import FieldRequest, study as field_study, validate as validate_field
from .fixtures import valley, city, example, pune, kalpa
from .network import MAX_CLOSED, distances, Scenario

app = FastAPI(title="ReLink classroom simulator", version="0.1.0")
app.include_router(polls)
scenarios = {s.id: s for s in (valley(), city(), example(), pune(), kalpa())}
root = Path(__file__).resolve().parents[1]
Hour = Annotated[int, Field(ge=1, le=24)]


class RequestPlan(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    network: str = 'example'
    order: list[int] = Field(max_length=MAX_CLOSED, description="Zero-based road indices in dispatch order. These are exactly the initial closures.")
    crews: int = Field(default=1, ge=1, le=3)
    hours: list[Hour] | None = Field(default=None, description="Optional duration for every road, in network order.")


def evaluate(s: Scenario, request: RequestPlan):
    """Independently score a dispatch permutation from raw edges, with no lookup table."""
    order = request.order
    if len(order) != len(set(order)) or any(i < 0 or i >= len(s.roads) for i in order):
        raise ValueError("Use each closed road index once and stay within this network.")
    if request.hours is not None and len(request.hours) != len(s.roads):
        raise ValueError("Supply one duration per road or omit hours.")
    durations = request.hours or [r.hours for r in s.roads]
    mask = sum(1 << i for i in order)
    free = [(0, i+1) for i in range(request.crews)]
    completed = {}
    jobs = []
    for index in order:
        start, crew = heapq.heappop(free)
        end = start + durations[index]
        completed.setdefault(end, []).append(index)
        heapq.heappush(free, (end, crew))
        jobs.append(dict(index=index, crew=crew, start=start, end=end))

    baseline = distances(s, 0)
    isolation = delay = previous = 0
    timeline = []
    for at, repairs in [(0, []), *sorted(completed.items())]:
        if timeline:
            isolation += timeline[-1]['isolated'] * (at - previous)
            delay += timeline[-1]['extra'] * (at - previous)
        for i in repairs:
            mask &= ~(1 << i)
        travel = distances(s, mask)
        isolated = sum(v.population for v, d in zip(s.nodes, travel) if d < 0)
        extra = sum(v.population * max(t - b, 0)
                    for v, t, b in zip(s.nodes, travel, baseline))
        timeline.append(dict(at=at, isolated=isolated, extra=extra, travel=travel))
        previous = at
    return dict(isolation=isolation, delay=delay, finish=previous, timeline=timeline, jobs=jobs)


@lru_cache(maxsize=1)
def geography_cases():
    return json.loads((root / "frontend/src/routeAudit.json").read_text())


@app.get("/api/geography/{network}")
def geography(network: str):
    """Frozen route checks. No user closures or live traffic are applied."""
    if network not in ("pune", "kalpa"):
        raise HTTPException(404, "No geographic audit for this network")
    return geography_cases()[network]


@app.get("/api/networks")
def networks():
    return list(scenarios.values())


@app.post("/api/evaluate")
def score(plan: RequestPlan):
    if plan.network not in scenarios:
        raise HTTPException(404, "Unknown network")
    try:
        return evaluate(scenarios[plan.network], plan)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc


@app.get("/", include_in_schema=False)
def simulator():
    path = root / "frontend/dist/index.html"
    if not path.is_file():
        path = root / "ReLink.html"
    if not path.is_file():
        raise HTTPException(503, "Run npm run build in frontend first.")
    return FileResponse(path)


@app.get("/vote.html", include_in_schema=False)
def phone_ballot():
    return FileResponse(root / "frontend/dist/vote.html")


@app.get("/ReLink_opening.mp4", include_in_schema=False)
def opening():
    return FileResponse(root / "frontend/public/ReLink_opening.mp4", media_type="video/mp4")


@app.get("/guide.html", include_in_schema=False)
def illustrated_guide():
    path = root / "frontend/dist/guide.html"
    if path.is_file():
        return FileResponse(path)
    # A Python-only checkout ships the simulator but has no local guide build.
    return RedirectResponse("https://relink-red.vercel.app/guide.html")


class OptimizeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    network: str
    closed: list[int] = Field(max_length=MAX_CLOSED)
    crews: int = Field(default=1, ge=1, le=3)
    hours: list[Hour] | None = Field(default=None, max_length=14)


@app.post("/api/optimize")
def optimize(request: OptimizeRequest):
    """Enumerate bounded dispatch orders, caching distances for each closure mask."""
    network = scenarios.get(request.network)
    if network is None:
        raise HTTPException(404, "Unknown network")
    return optimize_scenario(network, request)


def optimize_scenario(network: Scenario, request: OptimizeRequest):
    """Use the same search for the API and offline experiments without registering fixtures."""
    from functools import lru_cache
    from itertools import permutations
    from math import factorial

    if request.network != network.id:
        raise ValueError("The request must match the supplied scenario.")
    roads = request.closed
    if len(set(roads)) != len(roads) or any(i < 0 or i >= len(network.roads) for i in roads):
        raise HTTPException(422, "Supply distinct valid road indices.")
    if request.hours is not None and len(request.hours) != len(network.roads):
        raise HTTPException(422, "Supply one duration for every road.")
    hours = request.hours or [r.hours for r in network.roads]
    initial = sum(1 << i for i in roads)
    usual = distances(network, 0)

    @lru_cache(maxsize=128)
    def impact(mask):
        travel = distances(network, mask)
        isolated = sum(v.population for v, t in zip(network.nodes, travel) if t < 0)
        detour = sum(v.population * max(t-b, 0)
                      for v, t, b in zip(network.nodes, travel, usual))
        return isolated, detour

    def objective(order):
        ready = [0] * request.crews
        events = {}
        for i in order:
            done = ready[0] + hours[i]
            heapq.heapreplace(ready, done)
            events[done] = events.get(done, 0) | (1 << i)
        mask = initial
        last = isolation = delay = 0
        for at in sorted(events):
            people, extra = impact(mask)
            isolation += people * (at-last)
            delay += extra * (at-last)
            mask &= ~events[at]
            last = at
        return isolation, delay, last

    # Reproduce the offline solver's deterministic tie break.
    shortest = sorted(roads, key=lambda i: (hours[i], i))
    best = min(permutations(sorted(roads)), key=objective)
    if objective(shortest) == objective(best):
        best = shortest
    plan = RequestPlan(network=request.network, order=list(best), crews=request.crews,
                       hours=hours)
    return dict(order=list(best), checked=factorial(len(roads)), **evaluate(network, plan))


class SearchRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    network: str
    crews: int = Field(default=1, ge=1, le=3)
    closed: list[int] | None = Field(default=None, max_length=16)
    hours: list[Hour] | None = Field(default=None, max_length=36)


@app.post("/api/search")
def compare_search(request: SearchRequest):
    """Compare a feasible lookahead plan to an exact search with fixed resource limits."""
    from .search import compare, ladder, SIZES

    graph = scenarios.get(request.network)
    if graph is None:
        sizes = {f"scale-{n}": n for n in SIZES}
        if request.network not in sizes:
            raise HTTPException(404, "Unknown network")
        graph = ladder(sizes[request.network])
    closed = request.closed
    if closed is None:
        closed = [i for i, r in enumerate(graph.roads) if r.blocked]
    try:
        return compare(graph, closed, request.crews, request.hours)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc


@app.post("/api/field")
def plan_field(request: FieldRequest):
    """Dispatch with travel, equipment, precedence and shifts on a classroom drill."""
    graph = scenarios.get(request.network)
    if graph is None:
        raise HTTPException(404, "Unknown network")
    try:
        validate_field(graph, request)
        original = optimize_scenario(graph, OptimizeRequest(
            network=request.network, closed=request.closed, hours=request.hours, crews=request.crews))
        return field_study(graph, request, original["order"])
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
