import React, { useState, useEffect } from 'react';
import {
  Search,
  Navigation,
  Compass,
  AlertTriangle,
  CheckCircle2,
  Shield,
  Layers,
  Info,
  Clock,
  Database,
  ArrowRight,
} from 'lucide-react';
import { api } from '../services/api';
import { Road, AnalyzeRoadResponse } from '../types';
import { MapComponent } from '../components/MapComponent';
import { RiskBadge, getRiskConfig } from '../components/RiskBadge';

export const CheckRoadPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [roads, setRoads] = useState<Road[]>([]);
  const [selectedRoad, setSelectedRoad] = useState<Road | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>({
    lat: 13.0694,
    lng: 80.2612,
  });
  const [analysisResult, setAnalysisResult] = useState<AnalyzeRoadResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  // Load initial roads
  useEffect(() => {
    const init = async () => {
      try {
        const data = await api.getRoads();
        setRoads(data);
        // Analyze default location (Anna Salai Chennai)
        const analysis = await api.analyzeRoad({
          latitude: 13.0694,
          longitude: 80.2612,
        });
        setAnalysisResult(analysis);
        if (analysis.road) {
          setSelectedRoad(analysis.road);
        }
      } catch (err) {
        console.error('Failed to initialize road analysis:', err);
      } finally {
        setInitialLoading(false);
      }
    };
    init();
  }, []);

  // Handle Search Submission
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setLoading(true);
    try {
      const analysis = await api.analyzeRoad({ locationName: searchQuery.trim() });
      setAnalysisResult(analysis);
      if (analysis.road) {
        setSelectedRoad(analysis.road);
        setSelectedLocation({ lat: analysis.road.startLat, lng: analysis.road.startLng });
      }
    } catch (err) {
      alert('Location not found. Please try searching for "Anna Salai", "Poonamallee", "Marina", or "Chennai".');
    } finally {
      setLoading(false);
    }
  };

  // Handle Map Click
  const handleMapClick = async (lat: number, lng: number) => {
    setSelectedLocation({ lat, lng });
    setLoading(true);
    try {
      const analysis = await api.analyzeRoad({ latitude: lat, longitude: lng });
      setAnalysisResult(analysis);
      if (analysis.road) {
        setSelectedRoad(analysis.road);
      }
    } catch (err) {
      console.error('Analysis failed for clicked point:', err);
    } finally {
      setLoading(false);
    }
  };

  // Handle Use Current Location
  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setSelectedLocation({ lat: latitude, lng: longitude });
        try {
          const analysis = await api.analyzeRoad({ latitude, longitude });
          setAnalysisResult(analysis);
          if (analysis.road) {
            setSelectedRoad(analysis.road);
          }
        } catch (err) {
          console.error(err);
        } finally {
          setLoading(false);
        }
      },
      (error) => {
        // Fallback for demo if location denied
        alert(`Location access denied or unavailable (${error.message}). Falling back to Chennai center.`);
        handleMapClick(13.0827, 80.2707);
        setLoading(false);
      },
      { timeout: 8000 }
    );
  };

  // Select Road from list
  const handleSelectRoad = async (road: Road) => {
    setSelectedRoad(road);
    setSelectedLocation({ lat: road.startLat, lng: road.startLng });
    setLoading(true);
    try {
      const analysis = await api.analyzeRoad({ roadId: road.id });
      setAnalysisResult(analysis);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const currentAnalysis = analysisResult?.analysis;
  const currentRoad = analysisResult?.road || selectedRoad;
  const riskConfig = currentAnalysis ? getRiskConfig(currentAnalysis.riskLevel) : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header & Controls */}
      <div className="mb-8">
        <div className="flex items-center gap-2 text-teal-400 text-xs uppercase font-bold tracking-wider mb-2">
          <Compass size={16} />
          <span>Real-time Spatial Hazard Assessment</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          CHECK ROAD SAFETY
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Search a location, pick on the interactive map, or analyze your current corridor for flood and road hazards.
        </p>

        {/* Input Bar */}
        <div className="mt-6 flex flex-col md:flex-row gap-3">
          <form onSubmit={handleSearch} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <input
                type="text"
                placeholder="Search location or road (e.g., Anna Salai, Poonamallee, Chennai...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-slate-100 pl-10 pr-4 py-3 rounded-xl text-sm focus:outline-none focus:border-teal-500 transition-colors placeholder:text-slate-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-sm rounded-xl transition-all shadow-md shadow-teal-500/20 disabled:opacity-50"
            >
              {loading ? 'Analyzing...' : 'Search'}
            </button>
          </form>

          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={loading}
            className="px-5 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm rounded-xl border border-slate-700 flex items-center justify-center gap-2 transition-all shrink-0"
          >
            <Navigation size={16} className="text-teal-400" />
            <span>Use Current Location</span>
          </button>
        </div>

        {/* Quick Suggestion Pills */}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500">Quick Select:</span>
          {roads.map((r) => (
            <button
              key={r.id}
              onClick={() => handleSelectRoad(r)}
              className={`px-2.5 py-1 rounded-lg border transition-all ${
                selectedRoad?.id === r.id
                  ? 'bg-teal-500/20 border-teal-500/40 text-teal-300'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>
      </div>

      {/* Main Analysis Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Map View */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-200 flex items-center gap-2">
              <Layers size={18} className="text-teal-400" />
              Interactive Hazard & Risk Map
            </h2>
            <span className="text-xs text-slate-400">Click anywhere on the map to analyze</span>
          </div>

          <MapComponent
            roads={roads}
            selectedRoad={currentRoad}
            selectedLocation={selectedLocation}
            onSelectLocation={handleMapClick}
            height="540px"
          />
        </div>

        {/* Right: Road Analysis Output Card */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl flex-1 flex flex-col justify-between backdrop-blur-md">
            {initialLoading || !currentAnalysis ? (
              <div className="h-96 flex flex-col items-center justify-center text-slate-500 space-y-3">
                <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-sm">Calculating multi-factor road risk...</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Location & Title */}
                <div>
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Road Safety Analysis
                  </div>
                  <h3 className="text-2xl font-black text-white mt-1">
                    {currentRoad?.name || 'Selected Location'}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                    <span>{currentRoad?.city || 'Chennai'}</span>
                    <span>•</span>
                    <span className="font-mono">
                      {selectedLocation
                        ? `${selectedLocation.lat.toFixed(4)}°N, ${selectedLocation.lng.toFixed(4)}°E`
                        : ''}
                    </span>
                  </div>
                </div>

                {/* Main Risk Score Card */}
                <div className="p-5 rounded-2xl bg-slate-950/80 border border-slate-800 relative overflow-hidden">
                  <div className="flex items-end justify-between mb-3">
                    <div>
                      <div className="text-xs text-slate-400 font-medium">Risk Score</div>
                      <div className="text-4xl font-extrabold text-white font-mono mt-0.5">
                        {currentAnalysis.riskScore}{' '}
                        <span className="text-lg text-slate-500 font-normal">/ 100</span>
                      </div>
                    </div>
                    <RiskBadge level={currentAnalysis.riskLevel} size="lg" />
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden mb-2">
                    <div
                      className={`h-full transition-all duration-500 ${
                        currentAnalysis.riskScore <= 20
                          ? 'bg-emerald-500'
                          : currentAnalysis.riskScore <= 40
                          ? 'bg-lime-500'
                          : currentAnalysis.riskScore <= 60
                          ? 'bg-amber-500'
                          : currentAnalysis.riskScore <= 80
                          ? 'bg-orange-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(5, currentAnalysis.riskScore))}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                    <span>SAFE (0)</span>
                    <span>MODERATE (50)</span>
                    <span>CRITICAL (100)</span>
                  </div>
                </div>

                {/* Risk Breakdown Factors */}
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Configured Risk Breakdown
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-slate-950/40 border border-slate-800/80 flex items-center justify-between">
                      <span className="text-slate-400">Flood Risk (35%)</span>
                      <span className="font-mono font-bold text-slate-200">
                        {currentAnalysis.factors.floodRisk}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-950/40 border border-slate-800/80 flex items-center justify-between">
                      <span className="text-slate-400">Road Condition (25%)</span>
                      <span className="font-mono font-bold text-slate-200">
                        {currentAnalysis.factors.roadCondition}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-950/40 border border-slate-800/80 flex items-center justify-between">
                      <span className="text-slate-400">Weather Risk (15%)</span>
                      <span className="font-mono font-bold text-slate-200">
                        {currentAnalysis.factors.weatherRisk}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-950/40 border border-slate-800/80 flex items-center justify-between">
                      <span className="text-slate-400">Incident Risk (15%)</span>
                      <span className="font-mono font-bold text-slate-200">
                        {currentAnalysis.factors.incidentRisk}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Detected Hazards List */}
                <div>
                  <div className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                    Detected Hazards
                  </div>
                  <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                    {currentAnalysis.detectedHazards.map((hazard, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-xs flex items-start gap-2.5"
                      >
                        {hazard.severity === 'SAFE' ? (
                          <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="font-semibold text-slate-200">{hazard.type}</div>
                          <div className="text-slate-400 text-[11px] mt-0.5">{hazard.description}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recommendation Box */}
                <div className="p-4 rounded-xl bg-teal-950/30 border border-teal-500/30">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-teal-400 mb-1 flex items-center gap-1.5">
                    <Shield size={14} />
                    <span>Travel Recommendation</span>
                  </div>
                  <p className="text-sm font-bold text-slate-100">{currentAnalysis.recommendation}</p>
                </div>

                {/* Data Transparency & Source Tags */}
                <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <div className="flex items-center gap-1">
                    <Database size={12} />
                    <span>Sources:</span>
                    <div className="flex flex-wrap gap-1">
                      {currentAnalysis.dataSources.map((ds, i) => (
                        <span
                          key={i}
                          className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]"
                        >
                          {ds}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock size={12} />
                    <span>Conf: {Math.round(currentAnalysis.confidence * 100)}%</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
