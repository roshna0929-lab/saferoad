import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  Droplets,
  Route,
  Activity,
  Sparkles,
  MapPin,
  CheckCircle2,
  TrendingDown,
} from 'lucide-react';
import { api } from '../services/api';
import { Road } from '../types';
import { RiskBadge } from '../components/RiskBadge';

export const HomePage: React.FC = () => {
  const [sampleRoads, setSampleRoads] = useState<Road[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSample = async () => {
      try {
        const roads = await api.getRoads();
        setSampleRoads(roads.slice(0, 4));
      } catch (e) {
        console.error('Failed to load sample roads:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchSample();
  }, []);

  return (
    <div className="relative min-h-[calc(100vh-4rem)] flex flex-col justify-between overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-b from-teal-500/10 via-emerald-500/5 to-transparent blur-3xl pointer-events-none -z-10" />

      {/* Hero Section */}
      <section className="relative pt-16 pb-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto text-center">
        {/* Badge Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-teal-500/30 text-teal-300 text-xs font-medium mb-8 shadow-inner shadow-teal-500/10 backdrop-blur-md">
          <Sparkles size={14} className="text-teal-400" />
          <span>Real-time Risk Engine & Flood Detection</span>
        </div>

        {/* Title */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white mb-6">
          SAFE ROADS
        </h1>

        {/* Tagline */}
        <p className="text-xl sm:text-2xl font-semibold text-teal-400 mb-4 tracking-tight">
          Know the road before you go.
        </p>

        {/* Description */}
        <p className="text-base sm:text-lg text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
          AI-powered road safety and flood-risk analysis for safer travel decisions.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto">
          <Link
            to="/check-road"
            className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-bold text-base shadow-xl shadow-teal-500/25 hover:shadow-teal-500/40 transition-all flex items-center justify-center gap-2 group"
          >
            <span>Check Road Safety</span>
            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link
            to="/report-hazard"
            className="w-full sm:w-auto px-8 py-4 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 hover:text-white font-semibold text-base border border-slate-700/80 transition-all flex items-center justify-center gap-2"
          >
            <AlertTriangle size={18} className="text-amber-400" />
            <span>Report a Road Hazard</span>
          </Link>
        </div>
      </section>

      {/* Live Road Risk Preview Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 w-full">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Activity className="text-teal-400" size={20} />
              Monitored Corridors & Live Safety Index
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Live spatial analysis combining flood sensors, user reports, and road condition metrics
            </p>
          </div>
          <Link
            to="/check-road"
            className="text-xs text-teal-400 hover:text-teal-300 font-semibold flex items-center gap-1"
          >
            <span>View All Roads</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {loading
            ? [1, 2, 3, 4].map((n) => (
                <div key={n} className="h-36 rounded-xl bg-slate-900/50 animate-pulse border border-slate-800" />
              ))
            : sampleRoads.map((road) => {
                const segRisk = road.segments?.[0]?.riskLevel || 'LOW';
                const score = road.segments?.[0]?.riskScore ?? 30;
                return (
                  <div
                    key={road.id}
                    className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="font-bold text-sm text-slate-200 group-hover:text-teal-300 transition-colors line-clamp-1">
                          {road.name}
                        </h3>
                        <RiskBadge level={segRisk} size="sm" />
                      </div>
                      <div className="flex items-center gap-1 text-xs text-slate-400 mb-3">
                        <MapPin size={12} className="text-slate-500" />
                        <span>{road.city}, {road.state || road.country}</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                      <span className="text-slate-400">Risk Score:</span>
                      <span className="font-mono font-bold text-slate-200">{score} / 100</span>
                    </div>
                  </div>
                );
              })}
        </div>
      </section>

      {/* Feature Highlights Section */}
      <section className="border-t border-slate-800/80 bg-slate-950/40 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800">
              <div className="w-12 h-12 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 mb-4">
                <Droplets size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-100 mb-2">Flood & Waterlogging Risk</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Evaluates low-lying basins, active flood reports, and historical inundation zones to protect against submerged roads.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4">
                <ShieldCheck size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-100 mb-2">0–100 Weighted Risk Engine</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Combines 5 key parameters: Flood Risk (35%), Road Condition (25%), Weather (15%), Incidents (15%), and Historical Risk (10%).
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-4">
                <Route size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-100 mb-2">Safer Route Recommendation</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Doesn't just find the shortest path—recommends the route that actively avoids high flood zones and dangerous roads.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
