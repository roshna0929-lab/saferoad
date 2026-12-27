import axios from 'axios';
import {
  AnalyzeRoadResponse,
  HealthStatus,
  Road,
  AuthResponse,
  User,
  HazardReport,
  RouteCalculationResponse,
  RoutePreset,
  AdminStats,
  ReportStatus,
} from '../types';

const apiClient = axios.create({
  baseURL: '/api',
});

// Automatically inject JWT token from localStorage if present
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('safe_roads_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const api = {
  // Health
  getHealth: async (): Promise<HealthStatus> => {
    const res = await apiClient.get('/health');
    return res.data.data;
  },

  // Auth
  login: async (email: string, password: string): Promise<AuthResponse> => {
    const res = await apiClient.post('/auth/login', { email, password });
    return res.data.data;
  },

  register: async (name: string, email: string, password: string): Promise<AuthResponse> => {
    const res = await apiClient.post('/auth/register', { name, email, password });
    return res.data.data;
  },

  getMe: async (): Promise<User> => {
    const res = await apiClient.get('/auth/me');
    return res.data.data;
  },

  // Roads
  getRoads: async (params?: { search?: string; lat?: number; lng?: number }): Promise<Road[]> => {
    const res = await apiClient.get('/roads', { params });
    return res.data.data;
  },

  getRoadById: async (id: string): Promise<Road> => {
    const res = await apiClient.get(`/roads/${id}`);
    return res.data.data;
  },

  analyzeRoad: async (payload: {
    roadId?: string;
    locationName?: string;
    latitude?: number;
    longitude?: number;
  }): Promise<AnalyzeRoadResponse> => {
    const res = await apiClient.post('/roads/analyze', payload);
    return res.data.data;
  },

  // Hazard Reports
  createReport: async (formData: FormData): Promise<HazardReport> => {
    const res = await apiClient.post('/reports', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data.data;
  },

  getReports: async (status?: ReportStatus, roadId?: string): Promise<HazardReport[]> => {
    const res = await apiClient.get('/reports', { params: { status, roadId } });
    return res.data.data;
  },

  getReportById: async (id: string): Promise<HazardReport> => {
    const res = await apiClient.get(`/reports/${id}`);
    return res.data.data;
  },

  updateReportStatus: async (id: string, status: ReportStatus): Promise<HazardReport> => {
    const res = await apiClient.patch(`/reports/${id}/status`, { status });
    return res.data.data;
  },

  // Safe Routes Navigation
  getRoutePresets: async (): Promise<RoutePreset[]> => {
    const res = await apiClient.get('/routes/presets');
    return res.data.data;
  },

  calculateRoute: async (payload: {
    originLat: number;
    originLng: number;
    originName?: string;
    destLat: number;
    destLng: number;
    destName?: string;
  }): Promise<RouteCalculationResponse> => {
    const res = await apiClient.post('/routes/calculate', payload);
    return res.data.data;
  },

  // Admin Console
  getAdminStats: async (): Promise<AdminStats> => {
    const res = await apiClient.get('/admin/stats');
    return res.data.data;
  },

  getAdminReports: async (): Promise<HazardReport[]> => {
    const res = await apiClient.get('/admin/reports');
    return res.data.data;
  },

  verifyAdminReport: async (id: string): Promise<HazardReport> => {
    const res = await apiClient.post(`/admin/reports/${id}/verify`);
    return res.data.data;
  },

  rejectAdminReport: async (id: string): Promise<HazardReport> => {
    const res = await apiClient.post(`/admin/reports/${id}/reject`);
    return res.data.data;
  },
};

export default apiClient;
