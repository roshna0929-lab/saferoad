import React, { useState } from 'react';
import {
  AlertTriangle,
  UploadCloud,
  MapPin,
  Shield,
  CheckCircle2,
  Sparkles,
  Droplets,
  ArrowRight,
  Eye,
  AlertCircle,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { HazardReport, HazardType, Severity } from '../types';

export const ReportHazardPage: React.FC = () => {
  const [hazardType, setHazardType] = useState<HazardType>('WATERLOGGING');
  const [severity, setSeverity] = useState<Severity>('HIGH');
  const [latitude, setLatitude] = useState<number>(12.9815);
  const [longitude, setLongitude] = useState<number>(80.218);
  const [locationLabel, setLocationLabel] = useState<string>('Velachery Main Road (Near Lake Overflow)');
  const [description, setDescription] = useState<string>(
    'Heavy waterlogging accumulating over 1.5 feet deep across the left carriage lanes.',
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedReport, setSubmittedReport] = useState<HazardReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Quick preset locations
  const presets = [
    { name: 'Velachery Main Road', lat: 12.9815, lng: 80.218 },
    { name: 'Poonamallee Subway', lat: 13.0811, lng: 80.2536 },
    { name: 'Anna Salai (Thousand Lights)', lat: 13.0528, lng: 80.2505 },
    { name: 'Marina Beach Coastal', lat: 13.0838, lng: 80.2831 },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Math.round(pos.coords.latitude * 10000) / 10000);
        setLongitude(Math.round(pos.coords.longitude * 10000) / 10000);
        setLocationLabel('My Current GPS Position');
      },
      (err) => {
        alert(`Location unavailable (${err.message}). Using preset.`);
      },
      { timeout: 8000 },
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setError('Please provide a brief description of the hazard.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('type', hazardType);
      formData.append('severity', severity);
      formData.append('latitude', latitude.toString());
      formData.append('longitude', longitude.toString());
      formData.append('description', description);
      if (selectedFile) {
        formData.append('image', selectedFile);
      }

      const res = await api.createReport(formData);
      setSubmittedReport(res);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="text-center space-y-3 mb-8">
        <div className="inline-flex p-3 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
          <AlertTriangle size={32} />
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight">Report a Road Hazard</h1>
        <p className="text-sm text-slate-400 max-w-xl mx-auto">
          Submit flood reports, waterlogging, or severe road defects. Uploaded photographs undergo automated{' '}
          <strong className="text-teal-400 font-semibold">AI Vision Analysis</strong> and immediately update community safety scores.
        </p>
      </div>

      {submittedReport ? (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-slate-200 space-y-3">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-lg">
              <CheckCircle2 size={24} />
              <span>Hazard Report Successfully Submitted!</span>
            </div>
            <p className="text-xs text-slate-300">
              Report ID: <span className="font-mono text-white font-semibold">{submittedReport.id}</span> • Status:{' '}
              <span className="font-mono text-amber-400 font-bold uppercase">{submittedReport.status}</span>
            </p>
          </div>

          {/* AI Vision Analysis Preview */}
          {submittedReport.aiAnalysis && (
            <div className="p-6 rounded-2xl bg-slate-900/90 border border-teal-500/30 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-teal-400 text-xs uppercase font-bold tracking-wider">
                  <Sparkles size={16} />
                  <span>Automated AI Vision Analysis Result</span>
                </div>
                <div className="text-xs font-mono px-2 py-0.5 rounded bg-teal-500/10 text-teal-300 border border-teal-500/20">
                  Confidence: {Math.round(submittedReport.aiAnalysis.confidence * 100)}%
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Assessed Severity</div>
                  <div
                    className={`text-lg font-bold font-mono mt-1 ${
                      submittedReport.aiAnalysis.overallSeverity === 'CRITICAL'
                        ? 'text-rose-400'
                        : submittedReport.aiAnalysis.overallSeverity === 'HIGH'
                        ? 'text-amber-400'
                        : 'text-teal-400'
                    }`}
                  >
                    {submittedReport.aiAnalysis.overallSeverity}
                  </div>
                </div>

                {submittedReport.aiAnalysis.waterDepthCm !== undefined && (
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Droplets size={12} className="text-blue-400" />
                      <span>Estimated Water Depth</span>
                    </div>
                    <div className="text-lg font-bold text-blue-400 font-mono mt-1">
                      ~{submittedReport.aiAnalysis.waterDepthCm} cm
                    </div>
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Road Passability</div>
                  <div
                    className={`text-lg font-bold font-mono mt-1 ${
                      submittedReport.aiAnalysis.roadPassable ? 'text-amber-400' : 'text-rose-400'
                    }`}
                  >
                    {submittedReport.aiAnalysis.roadPassable ? 'CAUTION: PARTIAL PASS' : 'IMPASSABLE / BLOCKED'}
                  </div>
                </div>
              </div>

              {/* Detected Objects Tags */}
              <div className="space-y-2 pt-2">
                <div className="text-xs font-semibold text-slate-300">Identified Hazard Features:</div>
                <div className="space-y-1.5">
                  {submittedReport.aiAnalysis.detectedObjects.map((obj, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-teal-400"></span>
                        <span className="font-semibold text-slate-200">{obj.type.replace('_', ' ').toUpperCase()}</span>
                        <span className="text-slate-400">— {obj.detail}</span>
                      </div>
                      <span className="font-mono text-slate-400">{Math.round(obj.confidence * 100)}%</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-teal-500/10 border border-teal-500/20 text-xs text-teal-300">
                <strong>AI Recommendation:</strong> {submittedReport.aiAnalysis.recommendation}
              </div>
            </div>
          )}

          <div className="flex items-center justify-center gap-4 pt-4">
            <button
              onClick={() => {
                setSubmittedReport(null);
                setSelectedFile(null);
                setPreviewUrl(null);
              }}
              className="px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm rounded-xl transition-all"
            >
              Submit Another Report
            </button>
            <Link
              to="/check-road"
              className="px-6 py-2.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm rounded-xl transition-all shadow-md shadow-teal-500/20 flex items-center gap-1.5"
            >
              <span>View Road Safety Map</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl"
        >
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Hazard Type */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Hazard Type
              </label>
              <select
                value={hazardType}
                onChange={(e) => setHazardType(e.target.value as HazardType)}
                className="w-full bg-slate-950 border border-slate-700 text-slate-200 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-teal-500"
              >
                <option value="WATERLOGGING">Waterlogging / Standing Water</option>
                <option value="FLOOD">Flood / Submerged Roadway</option>
                <option value="POTHOLE">Pothole / Road Surface Damage</option>
                <option value="DAMAGED_ROAD">Damaged Road / Cave-in</option>
                <option value="ROAD_BLOCKAGE">Road Blockage / Debris</option>
                <option value="ACCIDENT">Accident / Obstruction</option>
                <option value="OTHER">Other Road Hazard</option>
              </select>
            </div>

            {/* Severity Rating */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Severity Level
              </label>
              <div className="grid grid-cols-4 gap-2">
                {(['LOW', 'MODERATE', 'HIGH', 'CRITICAL'] as Severity[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSeverity(lvl)}
                    className={`py-3 rounded-xl text-xs font-bold border transition-all ${
                      severity === lvl
                        ? lvl === 'CRITICAL'
                          ? 'bg-rose-500 text-white border-rose-500'
                          : lvl === 'HIGH'
                          ? 'bg-amber-500 text-slate-950 border-amber-500'
                          : lvl === 'MODERATE'
                          ? 'bg-yellow-500 text-slate-950 border-yellow-500'
                          : 'bg-emerald-500 text-slate-950 border-emerald-500'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Location Presets & Coordinates */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Location Coordinates
              </label>
              <button
                type="button"
                onClick={handleUseGPS}
                className="text-xs text-teal-400 hover:text-teal-300 font-semibold flex items-center gap-1"
              >
                <MapPin size={12} />
                <span>Use Current GPS</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2 mb-2">
              {presets.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => {
                    setLatitude(p.lat);
                    setLongitude(p.lng);
                    setLocationLabel(p.name);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    latitude === p.lat && longitude === p.lng
                      ? 'bg-teal-500/20 text-teal-300 border-teal-500/40'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs font-mono">LAT</span>
                <input
                  type="number"
                  step="0.0001"
                  value={latitude}
                  onChange={(e) => setLatitude(parseFloat(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 text-slate-100 pl-12 pr-4 py-2.5 rounded-xl text-xs font-mono focus:outline-none focus:border-teal-500"
                />
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-xs font-mono">LNG</span>
                <input
                  type="number"
                  step="0.0001"
                  value={longitude}
                  onChange={(e) => setLongitude(parseFloat(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 text-slate-100 pl-12 pr-4 py-2.5 rounded-xl text-xs font-mono focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Hazard Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe road conditions, water depth, blocked lanes, or potholes..."
              className="w-full bg-slate-950 border border-slate-700 text-slate-100 px-4 py-3 rounded-xl text-sm focus:outline-none focus:border-teal-500 leading-relaxed"
            />
          </div>

          {/* Photograph Upload with Live Preview */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Upload Photograph for AI Image Analysis
            </label>

            {previewUrl ? (
              <div className="relative rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 p-2 max-w-sm">
                <img src={previewUrl} alt="Hazard preview" className="w-full h-44 object-cover rounded-xl" />
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setPreviewUrl(null);
                  }}
                  className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-950/80 text-white hover:text-rose-400 border border-slate-700 transition-colors"
                >
                  <X size={16} />
                </button>
                <div className="p-2 text-xs text-teal-400 flex items-center gap-1.5">
                  <CheckCircle2 size={14} />
                  <span>Photo selected ({selectedFile?.name})</span>
                </div>
              </div>
            ) : (
              <label className="border-2 border-dashed border-slate-700 hover:border-teal-500/50 rounded-2xl p-6 text-center cursor-pointer transition-colors bg-slate-950/50 flex flex-col items-center justify-center group">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <UploadCloud className="mx-auto text-slate-400 group-hover:text-teal-400 mb-2 transition-colors" size={32} />
                <div className="text-sm font-semibold text-slate-200">Click or Drag & Drop photo here</div>
                <div className="text-xs text-slate-500 mt-1">PNG, JPG, WEBP up to 10MB (AI Flood & Defect Detection)</div>
              </label>
            )}
          </div>

          <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <Shield size={14} className="text-teal-400 shrink-0" />
              <span>Submissions immediately feed the real-time AI risk assessment model</span>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-8 py-3.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm rounded-xl transition-all shadow-md shadow-teal-500/20 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {submitting ? (
                <span>Running AI Vision Analysis...</span>
              ) : (
                <>
                  <span>Submit Hazard Report</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
