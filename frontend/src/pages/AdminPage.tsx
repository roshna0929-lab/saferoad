import React, { useState, useEffect } from 'react';
import {
  Lock,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Eye,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { api } from '../services/api';
import { HazardReport, AdminStats } from '../types';
import { useAuth } from '../context/AuthContext';

export const AdminPage: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [reports, setReports] = useState<HazardReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, reportsData] = await Promise.all([
        api.getAdminStats(),
        api.getAdminReports(),
      ]);
      setStats(statsData);
      setReports(reportsData);
    } catch (err) {
      console.warn('Admin data fetch failed:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleVerify = async (id: string) => {
    setActionLoadingId(id);
    try {
      await api.verifyAdminReport(id);
      setNotice(`Report #${id.slice(0, 8)} verified. Road safety weights updated.`);
      await loadData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to verify report.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReject = async (id: string) => {
    setActionLoadingId(id);
    try {
      await api.rejectAdminReport(id);
      setNotice(`Report #${id.slice(0, 8)} rejected.`);
      await loadData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to reject report.');
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase font-bold text-amber-400 mb-1">
            <Lock size={14} />
            <span>Administrator Management & Safety Moderation</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight">Reports & Risk Moderation Console</h1>
          <p className="text-sm text-slate-400 mt-1">
            Review community hazard submissions, inspect AI detections, and modulate road risk indices.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
            <CheckCircle2 size={14} />
            <span>Admin: {user?.email}</span>
          </div>
          <button
            onClick={loadData}
            disabled={loading}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white transition-colors"
            title="Refresh"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-4 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs flex items-center justify-between">
          <span>{notice}</span>
          <button onClick={() => setNotice(null)} className="text-slate-400 hover:text-white">&times;</button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="text-slate-400 text-xs font-semibold">Total Reports</div>
          <div className="text-2xl font-black text-white font-mono mt-1">{stats?.totalReports ?? '—'}</div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="text-slate-400 text-xs font-semibold">Pending Review</div>
          <div className="text-2xl font-black text-amber-400 font-mono mt-1">{stats?.pendingReports ?? '—'}</div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="text-slate-400 text-xs font-semibold">Verified Hazards</div>
          <div className="text-2xl font-black text-emerald-400 font-mono mt-1">{stats?.verifiedReports ?? '—'}</div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="text-slate-400 text-xs font-semibold">High Risk Roads</div>
          <div className="text-2xl font-black text-orange-400 font-mono mt-1">{stats?.highRiskRoads ?? '—'}</div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="text-slate-400 text-xs font-semibold">Active Floods</div>
          <div className="text-2xl font-black text-blue-400 font-mono mt-1">{stats?.activeFloodEvents ?? '—'}</div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="text-slate-400 text-xs font-semibold">Registered Users</div>
          <div className="text-2xl font-black text-teal-400 font-mono mt-1">{stats?.totalUsers ?? '—'}</div>
        </div>
      </div>

      {/* Moderation Queue */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-2">
            <ShieldAlert size={18} className="text-teal-400" />
            <h2 className="text-base font-bold text-slate-100">Live Hazard Moderation Queue</h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">{reports.length} Total Submissions</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950/60 text-xs uppercase text-slate-400 font-semibold border-b border-slate-800">
              <tr>
                <th className="px-6 py-4">Hazard Type</th>
                <th className="px-6 py-4">Corridor & Location</th>
                <th className="px-6 py-4">Description</th>
                <th className="px-6 py-4">AI Result</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    Loading moderation queue...
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    No reports submitted yet.
                  </td>
                </tr>
              ) : (
                reports.map((report) => {
                  const firstAnalysis = report.imageAnalyses?.[0];
                  return (
                    <tr key={report.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-6 py-4 font-bold text-white">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${
                            report.type === 'FLOOD' ? 'bg-rose-500'
                            : report.type === 'WATERLOGGING' ? 'bg-blue-500'
                            : report.type === 'POTHOLE' ? 'bg-amber-500'
                            : 'bg-teal-500'
                          }`} />
                          {report.type}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-xs font-semibold text-slate-200">
                          {report.road?.name || 'Unassigned Corridor'}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}
                        </div>
                      </td>
                      <td className="px-6 py-4 max-w-xs">
                        <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">{report.description}</p>
                        <span className="text-[10px] text-slate-500 block mt-1">
                          {report.user?.name || 'Community Member'} • {new Date(report.createdAt).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {firstAnalysis ? (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 text-xs font-mono font-semibold">
                              <Sparkles size={11} />
                              {firstAnalysis.overallSeverity}
                            </span>
                            {report.imageUrl && (
                              <button
                                onClick={() => setPreviewImage(report.imageUrl!)}
                                className="flex items-center gap-1 text-[11px] text-teal-400 hover:underline"
                              >
                                <Eye size={11} /> View Photo
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500 italic">No image</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                          report.status === 'VERIFIED'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : report.status === 'PENDING'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        }`}>
                          {report.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleVerify(report.id)}
                            disabled={actionLoadingId === report.id || report.status === 'VERIFIED'}
                            className="px-3 py-1.5 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 disabled:opacity-40 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                          >
                            <CheckCircle2 size={13} /> Verify
                          </button>
                          <button
                            onClick={() => handleReject(report.id)}
                            disabled={actionLoadingId === report.id || report.status === 'REJECTED'}
                            className="px-3 py-1.5 bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 disabled:opacity-40 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                          >
                            <XCircle size={13} /> Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Image Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-slate-200">Hazard Image Preview</span>
              <button onClick={() => setPreviewImage(null)} className="text-slate-400 hover:text-white text-lg font-bold">
                &times;
              </button>
            </div>
            <img src={previewImage} alt="Hazard evidence" className="w-full max-h-96 object-contain rounded-xl bg-slate-950" />
          </div>
        </div>
      )}
    </div>
  );
};
