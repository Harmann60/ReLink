"""Compute hospital travel times for every allowed combination of closed links."""
from pydantic import BaseModel, Field, model_validator
import networkx as nx

MAX_CLOSED = 7


class Community(BaseModel):
    name: str
    population: int = Field(ge=0)
    x: int
    y: int


class Road(BaseModel):
    name: str
    a: int
    b: int
    minutes: int = Field(gt=0)
    hours: int = Field(ge=1, le=24)
    path: str
    blocked: bool = False


class Scenario(BaseModel):
    id: str
    name: str
    event: str
    nodes: list[Community] = Field(min_length=2)
    roads: list[Road] = Field(min_length=1, max_length=14)

    @model_validator(mode='after')
    def check_graph(self):
        if self.nodes[0].population or not sum(n.population for n in self.nodes):
            raise ValueError('Node 0 must be a hospital. Include at least one resident elsewhere.')
        seen = set()
        for r in self.roads:
            pair = tuple(sorted((r.a, r.b)))
            if r.a == r.b or min(pair) < 0 or max(pair) >= len(self.nodes) or pair in seen:
                raise ValueError(f'Invalid or duplicate endpoints for {r.name}')
            seen.add(pair)
        if sum(r.blocked for r in self.roads) > MAX_CLOSED or -1 in distances(self, 0):
            raise ValueError('Check initial closures and baseline connectivity.')
        return self


def distances(scenario: Scenario, closed: int):
    """Bit i is 1 when road i is unavailable. A missing route gets -1."""
    graph = nx.Graph()
    graph.add_node(0)
    for i, r in enumerate(scenario.roads):
        if not closed & (1 << i):
            graph.add_edge(r.a, r.b, weight=r.minutes)
    times = nx.single_source_dijkstra_path_length(graph, 0)
    return [times.get(i, -1) for i in range(len(scenario.nodes))]


def compile_scenario(scenario: Scenario):
    # The small teaching networks can fit all allowed closure states offline.
    table = [distances(scenario, m) if m.bit_count() <= MAX_CLOSED else None
             for m in range(1 << len(scenario.roads))]
    return {**scenario.model_dump(), 'times': table, 'limit': MAX_CLOSED}
