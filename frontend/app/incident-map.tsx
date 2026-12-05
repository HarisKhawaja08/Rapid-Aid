"use client";

import dynamic from "next/dynamic";

export type MapArea = { south: number; north: number; west: number; east: number };
export type Point = { latitude: number; longitude: number };
export type MapReport = Point & { id: number; category: string; status: string };
export type MapUnit = Point & { id: number; name: string; unit_type: string; status: string; active: boolean };

export function insideArea(point: Point, area: MapArea) {
  return point.latitude >= area.south && point.latitude <= area.north
    && point.longitude >= area.west && point.longitude <= area.east;
}

export type MapProps = {
  area: MapArea;
  point?: Point;
  facilityPoint?: boolean;
  route?: [number, number][];
  onPick?: (point: Point) => void;
  reports?: MapReport[];
  units?: MapUnit[];
  selectedReport?: MapReport;
  onSelect?: (id: number) => void;
};

export default dynamic<MapProps>(() => import("./leaflet-map"), {
  ssr: false,
  loading: () => <p role="status">Loading map…</p>,
});
