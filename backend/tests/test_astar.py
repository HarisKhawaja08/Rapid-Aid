from math import inf
from unittest import TestCase

from app.ai.astar import astar


def dijkstra_costs(graph, start):
    """Independent reference: settle the cheapest remaining vertex by a linear scan."""
    remaining = set(graph)
    distance = dict.fromkeys(graph, inf)
    distance[start] = 0
    while remaining:
        node = min(remaining, key=distance.__getitem__)
        if distance[node] == inf:
            break
        remaining.remove(node)
        for neighbor, weight in graph[node]:
            distance[neighbor] = min(distance[neighbor], distance[node] + weight)
    return distance


class AStarTests(TestCase):
    def test_roadmap_example_with_and_without_heuristic(self):
        graph = {"S": [("A", 6), ("B", 3)], "A": [("G", 8)], "B": [("G", 5)], "G": []}
        estimates = {"S": 8, "A": 8, "B": 5, "G": 0}
        uninformed = astar(graph, "S", "G")
        informed = astar(graph, "S", "G", lambda node, goal: estimates[node])
        for result in (uninformed, informed):
            self.assertEqual(result.path, ("S", "B", "G"))
            self.assertEqual(result.cost, 8)
            self.assertEqual(result.cost, dijkstra_costs(graph, "S")["G"])
            self.assertGreaterEqual(result.execution_ms, 0)
        self.assertEqual((uninformed.expanded_nodes, informed.expanded_nodes), (3, 2))

    def test_all_pairs_match_dijkstra_including_one_way_and_disconnected_nodes(self):
        graph = {
            "A": [("B", 2), ("C", 9)],
            "B": [("A", 0), ("C", 1)],
            "C": [("D", 0)],
            "D": [],
            "isolated": [],
        }
        for start in graph:
            for goal, expected in dijkstra_costs(graph, start).items():
                with self.subTest(start=start, goal=goal):
                    result = astar(graph, start, goal)
                    if expected == inf:
                        self.assertEqual((result.path, result.cost), ((), None))
                    elif start == goal:
                        self.assertEqual((result.path, result.cost, result.expanded_nodes), ((start,), 0, 0))
                    else:
                        self.assertEqual((result.path[0], result.path[-1]), (start, goal))
                        path_cost = sum(dict(graph[a])[b] for a, b in zip(result.path, result.path[1:]))
                        self.assertEqual((result.cost, path_cost), (expected, expected))

    def test_stale_entry_is_skipped_before_expansion(self):
        graph = {"S": [("A", 5), ("B", 1)], "A": [("G", 10)], "B": [("A", 1)], "G": []}
        result = astar(graph, "S", "G")
        self.assertEqual((result.path, result.cost, result.expanded_nodes), (("S", "B", "A", "G"), 12, 3))

    def test_admissible_inconsistent_heuristic_can_reopen_a_vertex(self):
        graph = {"S": [("A", 3), ("B", 1)], "A": [("G", 4)], "B": [("A", 1)], "G": []}
        estimates = {"S": 0, "A": 0, "B": 5, "G": 0}
        result = astar(graph, "S", "G", lambda node, goal: estimates[node])
        self.assertEqual((result.path, result.cost), (("S", "B", "A", "G"), 6))

    def test_invalid_edges_are_rejected_even_when_a_direct_route_exists(self):
        for weight in (-1, inf, float("nan")):
            with self.subTest(weight=weight), self.assertRaises(ValueError):
                astar({"S": [("G", 1), ("A", 8)], "A": [("G", weight)], "G": []}, "S", "G")
