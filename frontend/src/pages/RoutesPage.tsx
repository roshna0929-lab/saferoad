import React, { useState, useEffect, useRef } from 'react';
import {
  Navigation,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  MapPin,
  Clock,
  Compass,
  Sparkles,
  Droplets,
  Activity,
  Layers,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { api } from '../services/api';
import { RouteCalculationResponse, RoutePreset, RouteOption } from '../types';
import { RiskBadge } from '../components/RiskBadge';

export const RoutesPage: React.FC = () => {
  const [presets, setPresets] = useState<RoutePreset[]>([]);
  const [selectedPreset, setSelectedPreset] = useState<RoutePreset | null>(null);
  const [originName, setOriginName] = useState('Chennai Central');
  const [originLat, setOriginLat] = useState(13.0827);
  const [originLng, setOriginLng] = useState(80.2755);

  const [destName, setDestName] = useState('Chennai International Airport');
  const [destLat, setDestLat] = useState(12.9941);
  const [destLng, setDestLng] = useState(80.1709);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RouteCalculationResponse | null>(null);
  const [activeRouteTab, setActiveRouteTab] = useState<'safe' | 'alternative'>('safe');

  // Map Ref
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Load presets on mount
  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.getRoutePresets();
        setPresets(data);
        if (data.length > 0) {
          handleSelectPreset(data[0]);
        }
      } catch (e) {
        console.error('Failed to load presets:', e);
      }
    };
    load();
  }, []);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [13.04, 80.22],
        zoom: 12,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; CartoDB & OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);

      layerGroupRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  // Calculate Route
  const handleCalculate = async (origLat: number, origLng: number, dLat: number, dLng: number, oName?: string, dName?: string) => {
    setLoading(true);
    try {
      const data = await api.calculateRoute({
        originLat: origLat,
        originLng: origLng,
        originName: oName || originName,
        destLat: dLat,
        destLng: dLng,
        destName: dName || destName,
      });
      setResult(data);
      renderRoutesOnMap(data);
    } catch (e) {
      console.error('Failed to calculate route:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPreset = (p: RoutePreset) => {
    setSelectedPreset(p);
    setOriginName(p.origin.name);
    setOriginLat(p.origin.lat);
    setOriginLng(p.origin.lng);
    setDestName(p.destination.name);
    setDestLat(p.destination.lat);
    setDestLng(p.destination.lng);
    handleCalculate(p.origin.lat, p.origin.lng, p.destination.lat, p.destination.lng, p.origin.name, p.destination.name);
  };

  // Render Routes on Leaflet Map
  const renderRoutesOnMap = (calc: RouteCalculationResponse) => {
    const map = mapInstanceRef.current;
    const lg = layerGroupRef.current;
    if (!map || !lg) return;

    lg.clearLayers();

    const safe = calc.recommendedRoute;
    const risky = calc.alternativeRoute;

    // Custom Icon helper
    const makeIcon = (bg: string, label: string) =>
      L.divIcon({
        className: 'custom-map-marker',
        html: `<div style="background-color: ${bg}; color: white; padding: 4px 8px; border-radius: 9999px; font-size: 11px; font-weight: 800; border: 2px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.4); display: flex; align-items: center; gap: 4px; white-space: nowrap;">${label}</div>`,
        iconSize: [80, 26],
        iconAnchor: [40, 13],
      });

    // 1. Origin Marker
    L.marker([calc.origin.lat, calc.origin.lng], {
      icon: makeIcon('#0284c7', 'ORIGIN'),
    })
      .bindPopup(`<strong>Origin:</strong> ${calc.origin.name}`)
      .addTo(lg);

    // 2. Destination Marker
    L.marker([calc.destination.lat, calc.destination.lng], {
      icon: makeIcon('#10b981', 'DESTINATION'),
    })
      .bindPopup(`<strong>Destination:</strong> ${calc.destination.name}`)
      .addTo(lg);

    // 3. Draw Route B (Risky Alternative) first in background
    const polyB = L.polyline(risky.geometry, {
      color: '#f43f5e',
      weight: 5,
      opacity: 0.85,
      dashArray: '8, 8',
    }).addTo(lg);
    polyB.bindPopup(`
      <div style="font-family: sans-serif; font-size: 12px;">
        <strong style="color: #e11d48;">Route B (Avoid — High Flood Risk)</strong><br/>
        Risk Score: ${risky.riskScore} / 100<br/>
        Distance: ${risky.distanceKm} km • Est: ${risky.durationMinutes} min<br/>
        <em>Traverses low-lying flood-prone corridors</em>
      </div>
    `);

    // 4. Draw Route A (Recommended Safe Route)
    const polyA = L.polyline(safe.geometry, {
      color: '#10b981',
      weight: 6,
      opacity: 0.95,
    }).addTo(lg);
    polyA.bindPopup(`
      <div style="font-family: sans-serif; font-size: 12px;">
        <strong style="color: #059669;">Route A (Recommended Safe Corridor)</strong><br/>
        Risk Score: ${safe.riskScore} / 100<br/>
        Distance: ${safe.distanceKm} km • Est: ${safe.durationMinutes} min<br/>
        <em>Avoids all active inundated underpasses</em>
      </div>
    `);

    // 5. Add Flood Hazard Markers along Route B
    risky.detectedHazards.forEach((h) => {
      const hazardIcon = L.divIcon({
        className: 'hazard-pulse-marker',
        html: `
          <div style="background-color: #ef4444; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: bold; border: 2px solid white; box-shadow: 0 0 12px rgba(239, 68, 68, 0.8); animation: pulse 1.5s infinite;">
            ⚠️
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      L.marker([h.lat, h.lng], { icon: hazardIcon })
        .bindPopup(`
          <div style="font-family: sans-serif; font-size: 12px;">
            <strong style="color: #b91c1c;">⚠️ ${h.type}</strong><br/>
            ${h.locationName}<br/>
            <span style="color: #6b7280; font-size: 10px;">Severity: ${h.severity}</span>
          </div>
        `)
        .addTo(lg);
    });

    // Fit map bounds to encompass both routes
    const group = L.featureGroup([polyA, polyB]);
    map.fitBounds(group.getBounds(), { padding: [40, 40] });
  };

  const currentActiveRoute: RouteOption | undefined =
    result ? (activeRouteTab === 'safe' ? result.recommendedRoute : result.alternativeRoute) : undefined;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-400 text-xs font-semibold mb-2">
            <Sparkles size={14} />
            <span>AI Multi-Path Flood Risk Engine</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">Safe Route Recommendation</h1>
          <p className="text-sm text-slate-400 mt-1">
            Evaluates alternative navigation corridors by waterlogging depth, active flood events, and historical road hazards.
          </p>
        </div>

        <button
          onClick={() => handleCalculate(originLat, originLng, destLat, destLng)}
          disabled={loading}
          className="self-start md:self-auto px-5 py-2.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm rounded-xl transition-all shadow-md shadow-teal-500/20 flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          <span>{loading ? 'Analyzing Corridors...' : 'Re-evaluate Routes'}</span>
        </button>
      </div>

      {/* Preset Corridor Selector */}
      <div className="space-y-2">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
          Popular Monitored Transit Corridors (Presets)
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {presets.map((p) => {
            const isSelected = selectedPreset?.id === p.id;
            return (
              <button
                key={p.id}
                onClick={() => handleSelectPreset(p)}
                className={`p-3.5 rounded-xl text-left border transition-all ${
                  isSelected
                    ? 'bg-teal-500/10 border-teal-500/50 text-white shadow-lg shadow-teal-500/10'
                    : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-bold line-clamp-1 mb-1 text-teal-300">{p.name}</div>
                <div className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{p.description}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Origin & Destination Inputs */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <MapPin size={14} className="text-sky-400" />
            <span>Origin Point</span>
          </label>
          <input
            type="text"
            value={originName}
            onChange={(e) => setOriginName(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 text-slate-100 px-4 py-2.5 rounded-xl text-xs font-medium focus:outline-none focus:border-teal-500"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
            <Navigation size={14} className="text-teal-400" />
            <span>Destination Point</span>
          </label>
          <input
            type="text"
            value={destName}
            onChange={(e) => setDestName(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 text-slate-100 px-4 py-2.5 rounded-xl text-xs font-medium focus:outline-none focus:border-teal-500"
          />
        </div>
      </div>

      {/* Main Map & Route Comparison Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Interactive Leaflet Route Map */}
        <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-2xl shadow-2xl flex flex-col h-[520px]">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
            <div className="flex items-center gap-2">
              <Layers size={16} className="text-teal-400" />
              <span className="text-xs font-bold text-slate-200">Interactive Multi-Path Corridor Map</span>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                <span className="text-slate-300">Route A (Safe)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-rose-500"></span>
                <span className="text-slate-300">Route B (Risky)</span>
              </div>
            </div>
          </div>

          <div ref={mapContainerRef} className="flex-1 w-full" style={{ minHeight: 0 }} />
        </div>

        {/* Route Details & AI Comparison Panel */}
        <div className="lg:col-span-5 space-y-4">
          {result && (
            <>
              {/* Safety Difference Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-slate-900 to-teal-500/10 border border-emerald-500/30">
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase mb-1">
                  <ShieldCheck size={16} />
                  <span>AI Route Safety Verdict</span>
                </div>
                <div className="text-sm font-semibold text-white">
                  Safe corridor saves{' '}
                  <span className="text-emerald-400 font-bold font-mono">
                    {result.safetyDifference.riskScoreDifference} risk points
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {result.safetyDifference.advice}
                </p>
              </div>

              {/* Toggle Route A vs Route B */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-900 border border-slate-800 rounded-xl">
                <button
                  onClick={() => setActiveRouteTab('safe')}
                  className={`py-2.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    activeRouteTab === 'safe'
                      ? 'bg-emerald-500 text-slate-950 shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ShieldCheck size={15} />
                  <span>ROUTE A (SAFE ✓)</span>
                </button>
                <button
                  onClick={() => setActiveRouteTab('alternative')}
                  className={`py-2.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    activeRouteTab === 'alternative'
                      ? 'bg-rose-500 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <AlertTriangle size={15} />
                  <span>ROUTE B (AVOID ⚠)</span>
                </button>
              </div>

              {/* Active Route Specs Card */}
              {currentActiveRoute && (
                <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold text-white text-base">{currentActiveRoute.name}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{currentActiveRoute.elevationProfile}</p>
                    </div>
                    <RiskBadge level={currentActiveRoute.riskLevel} size="md" />
                  </div>

                  {/* Metrics Row */}
                  <div className="grid grid-cols-3 gap-2 pt-2">
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-center">
                      <div className="text-[10px] text-slate-400 uppercase font-semibold">Distance</div>
                      <div className="text-base font-black text-white font-mono mt-0.5">
                        {currentActiveRoute.distanceKm} km
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-center">
                      <div className="text-[10px] text-slate-400 uppercase font-semibold">Est. Time</div>
                      <div className="text-base font-black text-white font-mono mt-0.5">
                        {currentActiveRoute.durationMinutes} min
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-center">
                      <div className="text-[10px] text-slate-400 uppercase font-semibold">Risk Index</div>
                      <div
                        className={`text-base font-black font-mono mt-0.5 ${
                          currentActiveRoute.riskScore > 60
                            ? 'text-rose-400'
                            : currentActiveRoute.riskScore > 30
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {currentActiveRoute.riskScore} / 100
                      </div>
                    </div>
                  </div>

                  {/* Factor Breakdown */}
                  <div className="space-y-2 pt-2">
                    <div className="text-xs font-bold text-slate-300">Composite Risk Weightings:</div>
                    <div className="space-y-1.5 text-xs">
                      <div>
                        <div className="flex justify-between text-slate-400 mb-1">
                          <span>Flood / Inundation Risk (35%)</span>
                          <span className="font-mono text-slate-200">
                            {currentActiveRoute.factors.floodRisk} / 100
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${
                              currentActiveRoute.factors.floodRisk > 60 ? 'bg-rose-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${currentActiveRoute.factors.floodRisk}%` }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-slate-400 mb-1">
                          <span>Road Surface Degradation (25%)</span>
                          <span className="font-mono text-slate-200">
                            {currentActiveRoute.factors.roadCondition} / 100
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-500"
                            style={{ width: `${currentActiveRoute.factors.roadCondition}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Hazards on this corridor */}
                  <div className="pt-2 border-t border-slate-800">
                    <div className="text-xs font-bold text-slate-300 mb-2">Detected Corridor Incidents:</div>
                    {currentActiveRoute.detectedHazards.length === 0 ? (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 flex items-center gap-2">
                        <ShieldCheck size={16} />
                        <span>No active flood alerts or high-severity obstructions on this path.</span>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {currentActiveRoute.detectedHazards.map((h, i) => (
                          <div
                            key={i}
                            className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300 flex items-center justify-between"
                          >
                            <div className="flex items-center gap-2">
                              <AlertTriangle size={14} className="text-rose-400 shrink-0" />
                              <span className="font-semibold">{h.type}:</span>
                              <span className="text-slate-300 line-clamp-1">{h.locationName}</span>
                            </div>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 uppercase">
                              {h.severity}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
