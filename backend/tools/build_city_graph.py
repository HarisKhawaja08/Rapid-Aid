"""Build the twin-city road extract from a Geofabrik Pakistan PBF (requires osmium)."""

import gzip
import json
from pathlib import Path
import sys

import osmium

from app.map_area import EAST, NORTH, SOUTH, WEST

ROAD_TYPES = {
    "motorway", "trunk", "primary", "secondary", "tertiary", "residential",
    "living_street", "unclassified", "service", "motorway_link", "trunk_link",
    "primary_link", "secondary_link", "tertiary_link",
}
SOURCE = "https://download.geofabrik.de/asia/pakistan.html"


def build(source):
    # Keep a margin so a route can leave the service rectangle and return.
    buffer = 0.025
    nodes = {}
    for node in osmium.FileProcessor(source, osmium.osm.NODE):
        lat, lon = node.location.lat, node.location.lon
        if SOUTH - buffer <= lat <= NORTH + buffer and WEST - buffer <= lon <= EAST + buffer:
            nodes[node.id] = (lat, lon)

    indices, points, edges = {}, [], set()
    for way in osmium.FileProcessor(source, osmium.osm.WAY):
        tags = way.tags
        road = tags.get("highway")
        if road not in ROAD_TYPES or tags.get("area") == "yes":
            continue
        access = next((tags.get(key) for key in ("motorcar", "motor_vehicle", "vehicle", "access") if key in tags), "")
        if access in ("private", "no", "agricultural", "forestry"):
            continue
        oneway = tags.get("oneway", "yes" if road == "motorway" or tags.get("junction") == "roundabout" else "no")
        prev = None
        for ref in way.nodes:
            point = nodes.get(ref.ref)
            if point is None:
                prev = None
                continue
            if ref.ref not in indices:
                indices[ref.ref] = len(points)
                points.append(point)
            current = indices[ref.ref]
            if prev is not None and current != prev:
                if oneway != "-1":
                    edges.add((prev, current))
                if oneway not in ("1", "yes", "true"):
                    edges.add((current, prev))
            prev = current

    with osmium.io.Reader(source) as reader:
        timestamp = reader.header().get("osmosis_replication_timestamp")
    output = Path(__file__).resolve().parents[1] / "app" / "data" / "twin-city-roads.json.gz"
    content = {"source": SOURCE, "timestamp": timestamp, "attribution": "© OpenStreetMap contributors, ODbL 1.0",
               "nodes": points, "edges": sorted(edges)}
    output.write_bytes(gzip.compress(json.dumps(content, separators=(",", ":")).encode(), compresslevel=5, mtime=0))
    print(f"{len(points):,} vertices, {len(edges):,} directed edges, snapshot {timestamp}", flush=True)


if __name__ == "__main__":
    build(sys.argv[1])
