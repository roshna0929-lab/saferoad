import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Road, RiskLevel } from '../types';
import { getRiskConfig } from './RiskBadge';

interface MapComponentProps {
  roads?: Road[];
  selectedRoad?: Road | null;
  selectedLocation?: { lat: number; lng: number } | null;
  onSelectLocation?: (lat: number, lng: number) => void;
  center?: [number, number];
  zoom?: number;
  height?: string;
  recommendedRouteCoordinates?: [number, number][];
  alternativeRouteCoordinates?: [number, number][];
}

export const MapComponent: React.FC<MapComponentProps> = ({
  roads = [],
  selectedRoad = null,
  selectedLocation = null,
  onSelectLocation,
  center = [13.0827, 80.2707], // Default to Chennai center
  zoom = 12,
  height = '500px',
  recommendedRouteCoordinates,
  alternativeRouteCoordinates,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      attributionControl: false,
    }).setView(center, zoom);

    // CartoDB Dark Matter Tiles for ultra-modern dark aesthetic
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19,
      subdomains: 'abcd',
    }).addTo(map);

    // Add layer group for dynamic markers/polylines
    const layerGroup = L.layerGroup().addTo(map);
    layerGroupRef.current = layerGroup;
    mapInstanceRef.current = map;

    // Handle map click
    map.on('click', (e: L.LeafletMouseEvent) => {
      if (onSelectLocation) {
        onSelectLocation(e.latlng.lat, e.latlng.lng);
      }
    });

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Update Center / Zoom
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    if (selectedLocation) {
      mapInstanceRef.current.setView([selectedLocation.lat, selectedLocation.lng], 13);
    }
  }, [selectedLocation]);

  // Update Layers (Roads, Hazards, Markers)
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    // 1. Draw Roads
    roads.forEach((road) => {
      let coords: [number, number][] = [];
      if (road.coordinates && road.coordinates.length > 0) {
        coords = road.coordinates;
      } else if (road.coordinatesJson) {
        try {
          coords = JSON.parse(road.coordinatesJson);
        } catch {
          coords = [
            [road.startLat, road.startLng],
            [road.endLat, road.endLng],
          ];
        }
      } else {
        coords = [
          [road.startLat, road.startLng],
          [road.endLat, road.endLng],
        ];
      }

      // Determine road risk level
      const segmentRisk = road.segments?.[0]?.riskLevel || 'LOW';
      const isSelected = selectedRoad?.id === road.id;
      const riskConfig = getRiskConfig(segmentRisk as RiskLevel);

      const polyline = L.polyline(coords, {
        color: riskConfig.color,
        weight: isSelected ? 7 : 4,
        opacity: isSelected ? 1 : 0.75,
        dashArray: isSelected ? undefined : '2, 6',
      }).addTo(layerGroup);

      polyline.bindPopup(`
        <div style="font-family: inherit; font-size: 13px;">
          <strong style="color: #38bdf8; font-size: 14px;">${road.name}</strong><br/>
          <span style="color: #94a3b8;">City:</span> ${road.city}<br/>
          <span style="color: #94a3b8;">Status:</span> <strong style="color: ${riskConfig.color};">${riskConfig.label}</strong><br/>
          <small style="color: #64748b;">${riskConfig.description}</small>
        </div>
      `);
    });

    // 2. Draw Recommended Route (if provided)
    if (recommendedRouteCoordinates && recommendedRouteCoordinates.length > 0) {
      const recLine = L.polyline(recommendedRouteCoordinates, {
        color: '#10b981', // Emerald green
        weight: 6,
        opacity: 0.95,
      }).addTo(layerGroup);

      recLine.bindPopup(`
        <div style="font-family: inherit; font-size: 13px;">
          <strong style="color: #34d399;">RECOMMENDED SAFE ROUTE ✓</strong><br/>
          <span style="color: #94a3b8;">Verified lowest hazard exposure</span>
        </div>
      `);
    }

    // 3. Draw Alternative Route (if provided)
    if (alternativeRouteCoordinates && alternativeRouteCoordinates.length > 0) {
      const altLine = L.polyline(alternativeRouteCoordinates, {
        color: '#f97316', // Orange
        weight: 5,
        opacity: 0.7,
        dashArray: '8, 8',
      }).addTo(layerGroup);

      altLine.bindPopup(`
        <div style="font-family: inherit; font-size: 13px;">
          <strong style="color: #fb923c;">ALTERNATIVE ROUTE ⚠</strong><br/>
          <span style="color: #94a3b8;">Higher road risk detected</span>
        </div>
      `);
    }

    // 4. Draw Selected Location Marker
    if (selectedLocation) {
      const customIcon = L.divIcon({
        className: 'custom-pin',
        html: `
          <div style="
            width: 28px;
            height: 28px;
            border-radius: 50%;
            background: #14b8a6;
            border: 3px solid #ffffff;
            box-shadow: 0 0 15px rgba(20, 184, 166, 0.8);
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <div style="width: 8px; height: 8px; border-radius: 50%; background: #ffffff;"></div>
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      L.marker([selectedLocation.lat, selectedLocation.lng], { icon: customIcon })
        .addTo(layerGroup)
        .bindPopup(`
          <div style="font-family: inherit; font-size: 13px;">
            <strong style="color: #2dd4bf;">Selected Location</strong><br/>
            Lat: ${selectedLocation.lat.toFixed(4)}, Lng: ${selectedLocation.lng.toFixed(4)}
          </div>
        `)
        .openPopup();
    }
  }, [roads, selectedRoad, selectedLocation, recommendedRouteCoordinates, alternativeRouteCoordinates]);

  return (
    <div className="relative w-full rounded-2xl border border-slate-800 shadow-2xl bg-slate-950">
      <div ref={mapContainerRef} style={{ height, borderRadius: '1rem', overflow: 'hidden' }} className="w-full" />

      {/* Map Legend */}
      <div className="absolute bottom-4 left-4 z-[400] bg-slate-900/90 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-slate-700/70 shadow-lg text-xs">
        <div className="font-semibold text-slate-200 mb-1.5 flex items-center gap-1.5">
          <span>Road Risk Index</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50"></span>
            <span className="text-slate-300">SAFE (0-20)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-lime-500"></span>
            <span className="text-slate-300">LOW (21-40)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
            <span className="text-slate-300">MODERATE (41-60)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span>
            <span className="text-slate-300">HIGH (61-80)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"></span>
            <span className="text-slate-300">CRITICAL (81-100)</span>
          </div>
        </div>
      </div>
    </div>
  );
};
