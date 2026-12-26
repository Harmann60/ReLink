"""On-demand routing, two-job lookahead and bounded exact event search."""
from itertools import combinations, permutations
from random import Random
from time import perf_counter

from .network import Community, Road, SearchNetwork, distances

SIZES = (8, 10, 12, 14, 16)
STATE_LIMIT = 12_000
TIME_LIMIT = 2.0


def ladder(size: int) -> SearchNetwork:
    """Fictional two-row grids. The hospital end starts completely blocked."""
    if size not in SIZES:
        raise ValueError("Unsupported ladder size")
    rng = Random(3100 + size)
    width = size // 2 + 4
    nodes = [Community(name=f"Site {i}" if i else "Hospital",
                       population=rng.randint(2, 60) * 50 if i else 0, x=i % width, y=i // width)
             for i in range(2 * width)]
    pairs = [(i, i + width) for i in range(width)]
    pairs.extend((i, i+1) for i in range(2 * width) if (i+1) % width)
    blocked = {0, width}
    blocked.update(rng.sample([i for i in range(len(pairs)) if i not in blocked], size - 2))
    roads = [Road(name=f"Link {i+1}", a=a, b=b, minutes=rng.randint(2, 20),
                  hours=rng.randint(1, 8), blocked=i in blocked, path="")
             for i, (a, b) in enumerate(pairs)]
    return SearchNetwork(id=f"scale-{size}", name=f"Ladder · {size} closures",
                         event="Synthetic", nodes=nodes, roads=roads)


class BudgetReached(Exception):
    pass


class Search:
    def __init__(self, network, closed, crews, hours=None):
        self.network = network
        self.hours = [r.hours for r in network.roads] if hours is None else hours
        if (len(closed) != len(set(closed)) or len(closed) > network.max_closed
                or any(i < 0 or i >= len(network.roads) for i in closed)
                or len(self.hours) != len(network.roads) or not 1 <= crews <= 3
                or any(not 1 <= h <= 24 for h in self.hours)):
            raise ValueError("Invalid closures, durations or crew count.")
        self.closed = tuple(sorted(closed))
        self.mask = sum(1 << i for i in closed)
        self.crews = crews
        self.shortest = tuple(sorted(closed, key=lambda i: (self.hours[i], i)))
        self.base = distances(network, 0)
        self.impacts = {0: (0, 0)}

    def impact(self, mask):
        if mask not in self.impacts:
            isolated = delay = 0
            for node, minutes, usual in zip(self.network.nodes, distances(self.network, mask), self.base):
                if minutes < 0:
                    isolated += node.population
                else:
                    delay += node.population * (minutes - usual)
            self.impacts[mask] = isolated, delay
        return self.impacts[mask]

    def score(self, order):
        """Score a complete priority list without compiling a 2^roads table."""
        ready = [0] * self.crews
        events = {}
        for road in order:
            first = min(ready)
            end = first + self.hours[road]
            ready[ready.index(first)] = end
            events[end] = events.get(end, 0) | (1 << road)
        last = isolation = delay = 0
        mask = self.mask
        for at in sorted(events):
            people, extra = self.impact(mask)
            isolation += people * (at - last)
            delay += extra * (at - last)
            last = at
            mask ^= events[at]
        return isolation, delay, last

    def result(self, score, order):
        if score == self.score(self.shortest):
            order = self.shortest
        return dict(order=list(order), isolation=score[0], delay=score[1], finish=score[2])

    def lookahead(self):
        """Try each possible next pair, simulate shortest-first tails, keep one job."""
        prefix, rest = (), self.shortest
        while len(rest) >= 2:
            candidates = (prefix + (a, b) + tuple(i for i in rest if i != a and i != b)
                          for a, b in permutations(rest, 2))
            # A pair can reconnect a site even when neither repair alone helps.
            chosen = min(candidates, key=self.score)[len(prefix)]
            prefix += (chosen,)
            rest = tuple(i for i in rest if i != chosen)
        order = prefix + rest
        return self.result(self.score(order), order)

    def exact(self, state_limit=STATE_LIMIT, time_limit=TIME_LIMIT):
        """Memoize optimal suffixes at simultaneous dispatch events."""
        deadline = perf_counter() + time_limit
        memo = {}
        states = 0

        def visit(waiting, active):
            # active contains (road, hours remaining), independent of crew identity.
            nonlocal states
            if perf_counter() >= deadline:
                raise BudgetReached("time_limit")
            key = (waiting, active)
            if key in memo:
                return memo[key]
            if states >= state_limit:
                raise BudgetReached("state_limit")
            states += 1
            if not waiting and not active:
                return (0, 0, 0), ()
            mask = sum(1 << i for i in waiting) | sum(1 << i for i, _ in active)
            people, extra = self.impact(mask)
            slots = min(len(waiting), self.crews - len(active))
            best = None
            # Equal-time starts commute. Sorted batches retain the first lexicographic optimum.
            for batch in combinations(waiting, slots):
                work = active + tuple((i, self.hours[i]) for i in batch)
                dt = min(h for _, h in work)
                running = tuple(sorted((i, h-dt) for i, h in work if h > dt))
                rest = tuple(i for i in waiting if i not in batch)
                (loss, delay, finish), suffix = visit(rest, running)
                candidate = ((loss + people * dt, delay + extra * dt, finish + dt), batch + suffix)
                if best is None or candidate < best:
                    best = candidate
            memo[key] = best
            return best

        try:
            score, order = visit(self.closed, ())
        except BudgetReached as exc:
            return dict(status=str(exc), states=states)
        return dict(status="optimal", states=states, **self.result(score, order))


def compare(network, closed, crews, hours=None, *, state_limit=STATE_LIMIT, time_limit=TIME_LIMIT):
    """Use independent caches for each timing. Never label a timed-out run optimal."""
    def measure(method, **kwargs):
        start = perf_counter()
        solver = Search(network, closed, crews, hours)
        result = method(solver, **kwargs)
        return {**result, "elapsedMs": round((perf_counter()-start)*1000, 3)}

    fast = measure(Search.lookahead)
    exact = measure(Search.exact, state_limit=state_limit, time_limit=time_limit)
    gap = None
    if exact["status"] == "optimal":
        gap = fast["isolation"] - exact["isolation"]
    return dict(network=network.id, roads=len(network.roads), closures=len(closed),
                crews=crews, stateLimit=state_limit, timeLimitMs=int(time_limit*1000),
                fast=fast, exact=exact, gap=gap)
