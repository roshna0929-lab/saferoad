export type RiskLevel = 'SAFE' | 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
export type Severity = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
export type HazardType =
  | 'FLOOD'
  | 'WATERLOGGING'
  | 'POTHOLE'
  | 'DAMAGED_ROAD'
  | 'ROAD_BLOCKAGE'
  | 'ACCIDENT'
  | 'OTHER';

export type ReportStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'RESOLVED';
export type Role = 'USER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  createdAt?: string;
  _count?: {
    reports?: number;
  };
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  tokenType: string;
}

export interface RoadSegment {
  id: string;
  roadId: string;
  segmentIndex: number;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  surfaceType?: string;
  laneCount: number;
  riskScore?: number;
  riskLevel?: RiskLevel;
}

export interface Road {
  id: string;
  name: string;
  city: string;
  state?: string;
  country: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  coordinatesJson?: string;
  coordinates?: [number, number][];
  segments?: RoadSegment[];
  distanceKm?: number;
}

export interface RiskFactors {
  floodRisk: number;
  roadCondition: number;
  weatherRisk: number;
  incidentRisk: number;
  historicalRisk: number;
}

export interface DetectedHazard {
  type: string;
  severity: Severity | 'SAFE';
  description: string;
}

export interface RoadAnalysis {
  riskScore: number;
  riskLevel: RiskLevel;
  confidence: number;
  factors: RiskFactors;
  dataSources: string[];
  detectedHazards: DetectedHazard[];
  recommendation: string;
  lastUpdated: string;
}

export interface AnalyzeRoadResponse {
  road: Road;
  analysis: RoadAnalysis;
}

export interface VisionDetection {
  type: string;
  confidence: number;
  severity: Severity;
  detail: string;
}

export interface ImageAnalysis {
  id: string;
  reportId?: string;
  imageUrl: string;
  overallSeverity: Severity;
  hazardsJson: string;
  provider: string;
  isMock: boolean;
  rawResponse?: string;
  createdAt: string;
}

export interface HazardReport {
  id: string;
  userId?: string;
  roadId?: string;
  latitude: number;
  longitude: number;
  type: HazardType;
  severity: Severity;
  description: string;
  imageUrl?: string;
  status: ReportStatus;
  verifiedAt?: string;
  verifiedBy?: string;
  createdAt: string;
  road?: {
    id: string;
    name: string;
    city: string;
    startLat?: number;
    startLng?: number;
  };
  user?: {
    id: string;
    name: string;
    email: string;
  };
  imageAnalyses?: ImageAnalysis[];
  aiAnalysis?: {
    overallSeverity: Severity;
    confidence: number;
    waterDepthCm?: number;
    roadPassable: boolean;
    detectedObjects: VisionDetection[];
    recommendation: string;
  };
}

export interface RouteHazard {
  type: string;
  severity: Severity;
  locationName: string;
  lat: number;
  lng: number;
  isFlood: boolean;
}

export interface RouteOption {
  id: string;
  name: string;
  isRecommended: boolean;
  riskScore: number;
  riskLevel: RiskLevel;
  distanceKm: number;
  durationMinutes: number;
  elevationProfile: string;
  factors: RiskFactors;
  detectedHazards: RouteHazard[];
  geometry: [number, number][];
  summary: string;
  color: string;
}

export interface RouteCalculationResponse {
  origin: { name: string; lat: number; lng: number };
  destination: { name: string; lat: number; lng: number };
  recommendedRoute: RouteOption;
  alternativeRoute: RouteOption;
  safetyDifference: {
    riskScoreDifference: number;
    timeDifferenceMin: number;
    advice: string;
  };
}

export interface RoutePreset {
  id: string;
  name: string;
  origin: { name: string; lat: number; lng: number };
  destination: { name: string; lat: number; lng: number };
  description: string;
}

export interface AdminStats {
  totalReports: number;
  pendingReports: number;
  verifiedReports: number;
  rejectedReports: number;
  totalRoads: number;
  highRiskRoads: number;
  activeFloodEvents: number;
  totalUsers: number;
}

export interface HealthStatus {
  status: string;
  service: string;
  database: string;
  timestamp: string;
  version: string;
}
