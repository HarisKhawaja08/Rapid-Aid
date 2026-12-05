"""Shortest-path search on a weighted directed adjacency list."""

from collections.abc import Callable, Hashable, Mapping, Sequence
from dataclasses import dataclass
from heapq import heappop, heappush
from itertools import count
from math import inf, isfinite
from time import perf_counter
from typing import Generic, TypeVar


Node = TypeVar("Node", bound=Hashable)


@dataclass(frozen=True)
class SearchResult(Generic[Node]):
    path: tuple[Node, ...]
    cost: float | None
    expanded_nodes: int
    execution_ms: float


def astar(
    graph: Mapping[Node, Sequence[tuple[Node, float]]],
    start: Node,
    goal: Node,
    heuristic: Callable[[Node, Node], float] | None = None,
) -> SearchResult[Node]:
    """Find a minimum-cost route. Include every vertex as a key, even sinks.

    The heuristic must be a nonnegative lower bound on the remaining cost, in
    the same units as the edge weights. The default estimate is zero.
    An unreachable goal returns an empty path and a cost of None.
    An expansion counts each time a vertex's outgoing edges are examined.
    """
    started = perf_counter()
    if start not in graph or goal not in graph:
        raise ValueError("Start and goal must be vertices in the graph.")
    validate_edges(graph)
    return search_validated_graph(graph, start, goal, heuristic, started)


def validate_edges(graph: Mapping[Node, Sequence[tuple[Node, float]]]) -> None:
    for edges in graph.values():
        for neighbor, weight in edges:
            if neighbor not in graph:
                raise ValueError(f"Unknown edge destination: {neighbor!r}")
            if not isfinite(weight) or weight < 0:
                raise ValueError("Edge weights must be finite and nonnegative.")


def search_validated_graph(
    graph: Mapping[Node, Sequence[tuple[Node, float]]],
    start: Node,
    goal: Node,
    heuristic: Callable[[Node, Node], float] | None,
    started: float | None = None,
) -> SearchResult[Node]:
    """Search an unchanged graph after validate_edges has succeeded."""
    if started is None:
        started = perf_counter()

    def estimate(node: Node) -> float:
        value = heuristic(node, goal) if heuristic is not None else 0.0
        if not isfinite(value) or value < 0 or (node == goal and value != 0):
            raise ValueError("Heuristic estimates must be finite, nonnegative, and zero at the goal.")
        return value

    # A sequence number breaks ties without comparing vertex identifiers.
    sequence = count()
    frontier = [(estimate(start), next(sequence), 0.0, start)]
    best_cost = {start: 0.0}
    parent: dict[Node, Node] = {}
    expanded = 0

    while frontier:
        _, _, cost, node = heappop(frontier)
        if cost != best_cost[node]:
            continue
        if node == goal:
            path = [node]
            while path[-1] != start:
                path.append(parent[path[-1]])
            return SearchResult(tuple(reversed(path)), cost, expanded, (perf_counter() - started) * 1000)

        expanded += 1
        for neighbor, weight in graph[node]:
            candidate = cost + weight
            if candidate < best_cost.get(neighbor, inf):
                best_cost[neighbor] = candidate
                parent[neighbor] = node
                heappush(frontier, (candidate + estimate(neighbor), next(sequence), candidate, neighbor))

    return SearchResult((), None, expanded, (perf_counter() - started) * 1000)
