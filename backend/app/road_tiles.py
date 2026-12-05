"""Serve local OSM road paths at the display zoom, including on a disconnected LAN."""
import sqlite3
import zlib
from functools import lru_cache
from pathlib import Path

from fastapi import APIRouter, HTTPException, Response

router = APIRouter()
DATA = Path(__file__).resolve().parent / "data/road-paths.geometry"
GRID_ZOOM = 15
EXTENT = 4096


@lru_cache(maxsize=128)
def tile_svg(z, x, y):
    scale = 2 ** (GRID_ZOOM - z)
    start_x, start_y = int(x * scale), int(y * scale)
    end_x, end_y = start_x + max(1, int(scale)) - 1, start_y + max(1, int(scale)) - 1
    size = EXTENT * scale
    offset_x, offset_y = (x * scale - start_x) * EXTENT, (y * scale - start_y) * EXTENT
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="{offset_x} {offset_y} {size} {size}">',
             '<rect x="0" y="0" width="100000" height="100000" fill="#eef2e9"/>']
    with sqlite3.connect(f"file:{DATA}?mode=ro", uri=True) as db:
        for tx, ty, compressed in db.execute(
            "SELECT x,y,geometry FROM paths WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ?",
            (start_x, end_x, start_y, end_y),
        ):
            path = zlib.decompress(compressed).decode("ascii")
            parts.append(f'<path transform="translate({(tx-start_x)*EXTENT} {(ty-start_y)*EXTENT})" '
                         f'fill="none" stroke="#768e83" stroke-width="{min(3, 0.8+(z-13)*0.36)}" '
                         f'vector-effect="non-scaling-stroke" d="{path}"/>')
    return "".join(parts) + "</svg>"


@router.get("/map/roads/{z}/{x}/{y}.svg")
def roads(z: int, x: int, y: int):
    if not 13 <= z <= 19 or not (0 <= x < 2**z and 0 <= y < 2**z):
        raise HTTPException(404)
    return Response(tile_svg(z, x, y), media_type="image/svg+xml",
                    headers={"Cache-Control": "public, max-age=86400"})
