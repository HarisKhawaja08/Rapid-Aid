"use client";

import { useEffect, useRef, useState } from "react";
import { divIcon, DomEvent, latLngBounds } from "leaflet";
import type { LatLngTuple } from "leaflet";
import { ImageOverlay, MapContainer, Marker, Popup, Polyline, Rectangle, TileLayer, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { MapProps, Point } from "./incident-map";
import { categoryLabel } from "./report-format";

const incident = divIcon({ className: "incident-pin", html: "!", iconSize: [24, 24], iconAnchor: [12, 12] });
const vehicle = divIcon({ className: "unit-pin", html: "+", iconSize: [24, 24], iconAnchor: [12, 12] });

function coordinates(point: Point): LatLngTuple {
  return [point.latitude, point.longitude];
}

function MapInteraction({ focus, onPick }: { focus?: Point; onPick?: MapProps["onPick"] }) {
  const map = useMapEvents({
    click(event) {
      onPick?.({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    },
    keydown(event) {
      if (event.originalEvent.key === "Enter" && event.originalEvent.target === map.getContainer()) {
        const center = map.getCenter();
        onPick?.({ latitude: center.lat, longitude: center.lng });
      }
    },
  });
  const lat = focus?.latitude;
  const lng = focus?.longitude;
  useEffect(() => {
    if (lat !== undefined && lng !== undefined) map.panTo([lat, lng]);
  }, [map, lat, lng]);
  return null;
}

function RouteBounds({ positions }: { positions: LatLngTuple[] }) {
  const map = useMap();
  const bounds = latLngBounds(positions);
  const south = bounds.getSouth(), west = bounds.getWest(), north = bounds.getNorth(), east = bounds.getEast();
  useEffect(() => {
    map.fitBounds([[south, west], [north, east]], { padding: [28, 28], maxZoom: 16 });
  }, [map, south, west, north, east]);
  return null;
}

function CityNavigation() {
  const map = useMap();
  const controls = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (controls.current) DomEvent.disableClickPropagation(controls.current);
  }, []);
  return <div ref={controls} className="map-city-controls" role="group" aria-label="Center map on a city">
    <button type="button" onClick={event => { event.stopPropagation(); map.setView([33.697, 73.064], 13); }}>Islamabad</button>
    <button type="button" onClick={event => { event.stopPropagation(); map.setView([33.601, 73.054], 13); }}>Rawalpindi</button>
  </div>;
}

function Streets({ onTileError }: { onTileError: (failed: boolean) => void }) {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      zIndex={2} detectRetina maxNativeZoom={19} maxZoom={19} eventHandlers={{ tileerror: () => onTileError(true), loading: () => onTileError(false) }} />;
}

export default function LeafletMap({ area, point, facilityPoint, route, onPick, reports, units, selectedReport, onSelect }: MapProps) {
  const [tilesFailed, setTilesFailed] = useState(false);
  return (
    <section aria-label={facilityPoint ? "Facility location and response map" : onPick ? "Choose an incident location" : "Incident and unit locations"}>
      <MapContainer className="incident-map" bounds={[[area.south, area.west], [area.north, area.east]]}
        scrollWheelZoom={false}>
        <ImageOverlay pane="tilePane" zIndex={0} url="/twin-city-overview.webp"
          bounds={[[area.south, area.west], [area.north, area.east]]} />
        <TileLayer url="/api/map/roads/{z}/{x}/{y}.svg" minZoom={13} maxZoom={19} zIndex={1}
          bounds={[[area.south, area.west], [area.north, area.east]]} />
        <Streets onTileError={setTilesFailed} />
        {!route && <CityNavigation />}
        <Rectangle bounds={[[area.south, area.west], [area.north, area.east]]}
          interactive={false} pathOptions={{ color: "#035c60", weight: 2, dashArray: "6 4", fillOpacity: 0.035 }} />
        <MapInteraction focus={route ? undefined : point ?? selectedReport} onPick={onPick} />
        {route && <><Polyline positions={route} pathOptions={{color: "#136ba1", weight: 5}} />
          <RouteBounds positions={route} /></>}
        {point && <Marker position={coordinates(point)} icon={facilityPoint ? vehicle : incident} title={facilityPoint ? "Station entrance" : "Selected incident location"} />}
        {reports?.map(report => <Marker key={report.id} position={coordinates(report)} icon={incident}
          title={`Report #${report.id}`} zIndexOffset={selectedReport?.id === report.id ? 100 : 0}
          eventHandlers={{ click: () => onSelect?.(report.id) }}>
          <Popup>#{report.id} · {categoryLabel(report.category)}<br />{report.status.replaceAll("_", " ")}</Popup>
        </Marker>)}
        {units?.map(unit => <Marker key={unit.id} position={coordinates(unit)} icon={vehicle} title={unit.name}>
          <Popup>{unit.name} · {unit.unit_type.replaceAll("_", " ")}<br />{unit.active ? unit.status : "Inactive"}</Popup>
        </Marker>)}
      </MapContainer>
      {tilesFailed && <p className="tile-error" role="status">Street imagery is unavailable here. The local map shows mapped roads.</p>}
      <div className="map-legend">{facilityPoint && <span><b className="unit-pin">+</b> Station entrance</span>}
        {((onPick && !facilityPoint) || reports) && <span><b className="incident-pin">!</b> Incident</span>}
        {units && <span><b className="unit-pin">+</b> Simulated unit</span>}
        <span><i /> Demo boundary</span>
      </div>
    </section>
  );
}
