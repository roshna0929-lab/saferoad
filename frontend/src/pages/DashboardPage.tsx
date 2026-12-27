import React, { useEffect, useState } from 'react';
import { Shield, AlertTriangle, Droplets, MapPin, Activity, CheckCircle2, Search, Filter } from 'lucide-react';
import { api } from '../services/api';
import { Road, AdminStats } from '../types';
import { RiskBadge } from '../components/RiskBadge';
import { Link } from 'react-router-dom';

export const DashboardPage: React.FC = () => {
  const [roads, setRoads] = useState<Road[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [filterLevel, setFilterLevel] = useState<string>('ALL');
  const [search, setSearch] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [roadsData, statsData] = await Promise.all([
          api.getRoads(),
          api.getAdminStats().catch(() => null),
        ]);
        setRoads(roadsData);
        if (statsData) setStats(statsData);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filteredRoads = roads.filter((r) => {
    const seg = r.segments?.[0];
    const level = seg?.riskLevel || 'LOW';

    const matchesSearch =
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.city.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;
    if (filterLevel === 'ALL') return true;
    if (filterLevel === 'CRITICAL' && (level === 'CRITICAL' || level === 'HIGH')) return true;
    if (filterLevel === 'SAFE' && (level === 'SAFE' || level === 'LOW')) return true;
    return level === filterLevel;
  });

  const avgRisk =
    roads.length > 0
      ? Math.round(
          roads.reduce((acc, r) => acc + (r.segments?.[0]?.riskScore ?? 30), 0) / roads.length,
        )
      : 36;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-black text-white tracking-tight">Road Safety & Flood Risk Intelligence</h1>
        <p className="text-sm text-slate-400 mt-1">
          City-wide monitored arterial corridors, active flood hazard exposure, and spatial incident density.
        </p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-2">
            <span>MONITORED CORRIDORS</span>
            <Activity size={16} className="text-teal-400" />
          </div>
          <div className="text-3xl font-extrabold text-white font-mono">{roads.length}</div>
          <div className="text-[11px] text-teal-400 mt-1 flex items-center gap-1">
            <CheckCircle2 size={12} /> Active geo-spatial coverage
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-2">
            <span>ACTIVE FLOOD ZONES</span>
            <Droplets size={16} className="text-blue-400" />
          </div>
          <div className="text-3xl font-extrabold text-blue-400 font-mono">
            {stats?.activeFloodEvents ?? 1}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Velachery Lake Overflow Catchment</div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-2">
            <span>VERIFIED HAZARD REPORTS</span>
            <AlertTriangle size={16} className="text-amber-400" />
          </div>
          <div className="text-3xl font-extrabold text-amber-400 font-mono">
            {stats?.verifiedReports ?? 2}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Underpass waterlogging & potholes</div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-2">
            <span>AVERAGE RISK INDEX</span>
            <Shield size={16} className="text-emerald-400" />
          </div>
          <div className="text-3xl font-extrabold text-emerald-400 font-mono">{avgRisk} / 100</div>
          <div className="text-[11px] text-emerald-400/80 mt-1">Weighted city-wide safety average</div>
        </div>
      </div>

      {/* Monitored Corridors Table with Search & Filter */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-950/40">
          <div>
            <h2 className="text-base font-bold text-slate-100">Live Corridors Safety Index</h2>
            <p className="text-xs text-slate-400 mt-0.5">Automated 0–100 Weighted Road Safety & Flood Scoring</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Filter roads..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="bg-slate-950 border border-slate-700 text-slate-200 pl-8 pr-3 py-1.5 rounded-xl text-xs focus:outline-none focus:border-teal-500 w-44"
              />
            </div>

            {/* Filter pills */}
            <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs">
              {['ALL', 'CRITICAL', 'SAFE'].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setFilterLevel(lvl)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                    filterLevel === lvl
                      ? 'bg-teal-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lvl === 'CRITICAL' ? 'High Risk' : lvl === 'SAFE' ? 'Low Risk' : 'All'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950/60 text-xs uppercase text-slate-400 font-semibold border-b border-slate-800">
              <tr>
                <th className="px-6 py-4">Road Name</th>
                <th className="px-6 py-4">City / Region</th>
                <th className="px-6 py-4">Lanes & Surface</th>
                <th className="px-6 py-4">Risk Level</th>
                <th className="px-6 py-4">Score</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    Loading corridors...
                  </td>
                </tr>
              ) : filteredRoads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    No matching corridors found.
                  </td>
                </tr>
              ) : (
                filteredRoads.map((road) => {
                  const seg = road.segments?.[0];
                  const level = seg?.riskLevel || 'LOW';
                  const score = seg?.riskScore ?? 30;
                  return (
                    <tr key={road.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-6 py-4 font-semibold text-white flex items-center gap-2">
                        <MapPin size={16} className="text-teal-400 shrink-0" />
                        <span>{road.name}</span>
                      </td>
                      <td className="px-6 py-4 text-slate-400">
                        {road.city}, {road.state || road.country}
                      </td>
                      <td className="px-6 py-4 text-slate-400 text-xs">
                        {seg?.laneCount || 4} lanes • {seg?.surfaceType || 'Asphalt'}
                      </td>
                      <td className="px-6 py-4">
                        <RiskBadge level={level} size="sm" />
                      </td>
                      <td className="px-6 py-4 font-mono font-bold text-slate-200">
                        {score} / 100
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link
                          to={`/check-road`}
                          className="text-xs text-teal-400 hover:text-teal-300 font-semibold hover:underline"
                        >
                          Analyze & Map &rarr;
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
