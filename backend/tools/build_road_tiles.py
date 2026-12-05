"""Build resolution-independent road geometry from the same OSM snapshot used for routing."""
import gzip
import json
import math
import sqlite3
import zlib
from collections import defaultdict
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "app/data"
GRID = 2**15
EXTENT = 4096


def project(lat, lon):
    scale = GRID * EXTENT
    return (round((lon + 180) / 360 * scale),
            round((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * scale))


def main():
    with gzip.open(DATA / "twin-city-roads.json.gz", "rt") as source:
        graph = json.load(source)
    points = [project(*point) for point in graph.pop("nodes")]
    tiles = defaultdict(bytearray)
    seen = set()
    for a, b in graph["edges"]:
        key = min(a, b) * len(points) + max(a, b)
        if key in seen:
            continue
        seen.add(key)
        x1, y1 = points[a]
        x2, y2 = points[b]
        for tx in range(min(x1, x2)//EXTENT, max(x1, x2)//EXTENT + 1):
            for ty in range(min(y1, y2)//EXTENT, max(y1, y2)//EXTENT + 1):
                tiles[tx, ty].extend(f"M{x1-tx*EXTENT} {y1-ty*EXTENT}l{x2-x1} {y2-y1}".encode())
    target = DATA / "road-paths.geometry"
    with sqlite3.connect(target.with_suffix(".building")) as db:
        db.execute("CREATE TABLE paths(x INTEGER,y INTEGER,geometry BLOB,PRIMARY KEY(x,y)) WITHOUT ROWID")
        db.executemany("INSERT INTO paths VALUES(?,?,?)",
                       ((x, y, zlib.compress(path)) for (x, y), path in tiles.items()))
    target.with_suffix(".building").replace(target)
    print(f"{len(seen):,} distinct segments across {len(tiles):,} tiles")


if __name__ == "__main__":
    main()
