"""Shortest road distances on the cached Islamabad–Rawalpindi simulation network."""

import gzip
import json
from collections import defaultdict
from functools import lru_cache
from math import asin, cos, radians, sin, sqrt
from pathlib import Path

from .astar import search_validated_graph, validate_edges


def metres(first, second):
    lat1, lon1 = map(radians, first)
    lat2, lon2 = map(radians, second)
    hav = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin((lon2 - lon1) / 2) ** 2
    return 12_742_000 * asin(min(1, sqrt(hav)))


@lru_cache(maxsize=1)
def network():
    path = Path(__file__).resolve().parents[1] / "data" / "twin-city-roads.json.gz"
    with gzip.open(path, "rt") as source:
        data = json.load(source)
    points = data["nodes"]
    graph = {i: [] for i in range(len(points))}
    for start, end in data["edges"]:
        graph[start].append((end, metres(points[start], points[end])))
    validate_edges(graph)
    grid = defaultdict(list)
    for i, (lat, lon) in enumerate(points):
        grid[int(lat * 200), int(lon * 200)].append(i)
    return points, graph, grid


@lru_cache(maxsize=2048)
def nearest_node(latitude, longitude):
    points, _, grid = network()
    target = (latitude, longitude)
    row, col = int(latitude * 200), int(longitude * 200)
    candidates = (i for y in range(row - 1, row + 2) for x in range(col - 1, col + 2)
                  for i in grid.get((y, x), ()))
    distance, node = min(((metres(points[i], target), i) for i in candidates), default=(float("inf"), None))
    return node if distance <= 350 else None


def road_route(start, goal):
    points, graph, _ = network()
    result = search_validated_graph(graph, start, goal, lambda a, b: metres(points[a], points[b]))
    if result.cost is None:
        return None
    return result.cost, [points[node] for node in result.path]
