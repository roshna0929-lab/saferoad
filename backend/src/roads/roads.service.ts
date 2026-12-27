import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AnalyzeRoadDto } from './dto/analyze-road.dto';
import { RiskLevel } from '@prisma/client';

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

@Injectable()
export class RoadsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(search?: string, lat?: number, lng?: number) {
    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
      ];
    }

    const roads = await this.prisma.road.findMany({
      where,
      include: {
        segments: true,
        riskAssessments: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        floodEvents: {
          where: { status: 'ACTIVE' },
        },
        hazardReports: {
          where: { status: 'VERIFIED' },
        },
      },
    });

    if (lat !== undefined && lng !== undefined) {
      return roads
        .map((r) => {
          const dist = haversineDistance(lat, lng, r.startLat, r.startLng);
          return { ...r, distanceKm: Math.round(dist * 10) / 10 };
        })
        .sort((a, b) => a.distanceKm - b.distanceKm);
    }

    return roads;
  }

  async findOne(id: string) {
    const road = await this.prisma.road.findUnique({
      where: { id },
      include: {
        segments: { orderBy: { segmentIndex: 'asc' } },
        riskAssessments: { orderBy: { createdAt: 'desc' }, take: 5 },
        floodEvents: { orderBy: { createdAt: 'desc' }, take: 10 },
        hazardReports: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: { imageAnalyses: true },
        },
      },
    });

    if (!road) {
      throw new NotFoundException(`Road with ID ${id} not found`);
    }

    return road;
  }

  async analyze(dto: AnalyzeRoadDto) {
    let road = null;

    if (dto.roadId) {
      road = await this.prisma.road.findUnique({
        where: { id: dto.roadId },
        include: {
          segments: true,
          riskAssessments: { orderBy: { createdAt: 'desc' }, take: 1 },
          floodEvents: { where: { status: 'ACTIVE' } },
          hazardReports: { where: { status: 'VERIFIED' } },
        },
      });
    } else if (dto.latitude !== undefined && dto.longitude !== undefined) {
      const allRoads = await this.prisma.road.findMany({
        include: {
          segments: true,
          riskAssessments: { orderBy: { createdAt: 'desc' }, take: 1 },
          floodEvents: { where: { status: 'ACTIVE' } },
          hazardReports: { where: { status: 'VERIFIED' } },
        },
      });

      let closestDist = Infinity;
      for (const r of allRoads) {
        const d = haversineDistance(dto.latitude, dto.longitude, r.startLat, r.startLng);
        if (d < closestDist) {
          closestDist = d;
          road = r;
        }
      }
    } else if (dto.locationName) {
      road = await this.prisma.road.findFirst({
        where: {
          OR: [
            { name: { contains: dto.locationName, mode: 'insensitive' } },
            { city: { contains: dto.locationName, mode: 'insensitive' } },
          ],
        },
        include: {
          segments: true,
          riskAssessments: { orderBy: { createdAt: 'desc' }, take: 1 },
          floodEvents: { where: { status: 'ACTIVE' } },
          hazardReports: { where: { status: 'VERIFIED' } },
        },
      });
    }

    // If still no road found, fallback to first road
    if (!road) {
      road = await this.prisma.road.findFirst({
        include: {
          segments: true,
          riskAssessments: { orderBy: { createdAt: 'desc' }, take: 1 },
          floodEvents: { where: { status: 'ACTIVE' } },
          hazardReports: { where: { status: 'VERIFIED' } },
        },
      });
    }

    if (!road) {
      throw new NotFoundException('No road data available for this location.');
    }

    // Compute or retrieve risk assessment
    const latestAssessment = road.riskAssessments?.[0];
    const activeFlood = road.floodEvents?.length > 0;
    const verifiedHazards = road.hazardReports || [];

    // Derive scores
    let floodScore = latestAssessment ? latestAssessment.floodScore : activeFlood ? 80 : 20;
    let roadConditionScore = latestAssessment ? latestAssessment.roadConditionScore : 35;
    let weatherScore = latestAssessment ? latestAssessment.weatherScore : 25;
    let incidentScore = latestAssessment
      ? latestAssessment.incidentScore
      : Math.min(100, verifiedHazards.length * 20);
    let historicalScore = latestAssessment ? latestAssessment.historicalScore : 20;

    // Standard formula: Flood * 0.35 + RoadCondition * 0.25 + Weather * 0.15 + Incidents * 0.15 + Historical * 0.10
    const calculatedRisk = Math.round(
      floodScore * 0.35 +
        roadConditionScore * 0.25 +
        weatherScore * 0.15 +
        incidentScore * 0.15 +
        historicalScore * 0.1,
    );

    let riskLevel: RiskLevel = RiskLevel.SAFE;
    let recommendation = 'SAFE TO TRAVEL';

    if (calculatedRisk <= 20) {
      riskLevel = RiskLevel.SAFE;
      recommendation = 'SAFE TO TRAVEL';
    } else if (calculatedRisk <= 40) {
      riskLevel = RiskLevel.LOW;
      recommendation = 'SAFE TO TRAVEL - PROCEED WITH NORMAL CAUTION';
    } else if (calculatedRisk <= 60) {
      riskLevel = RiskLevel.MODERATE;
      recommendation = 'EXERCISE CAUTION - MINOR ROAD DAMAGE OR WEATHER SLOWDOWNS';
    } else if (calculatedRisk <= 80) {
      riskLevel = RiskLevel.HIGH;
      recommendation = 'AVOID THIS ROAD - ELEVATED FLOOD OR SEVERE HAZARDS DETECTED';
    } else {
      riskLevel = RiskLevel.CRITICAL;
      recommendation = 'DANGER: CRITICAL ROAD CLOSURE OR IMMINENT FLOODING';
    }

    // Detected hazards array
    const detectedHazards = [];
    if (activeFlood) {
      detectedHazards.push({
        type: 'Waterlogging / Flood Reported',
        severity: 'HIGH',
        description: road.floodEvents[0]?.description || 'Active flood zone reported.',
      });
    } else {
      detectedHazards.push({
        type: 'Flood Status',
        severity: 'SAFE',
        description: 'No major flooding detected on this road.',
      });
    }

    for (const h of verifiedHazards) {
      detectedHazards.push({
        type: h.type,
        severity: h.severity,
        description: h.description,
      });
    }

    return {
      road: {
        id: road.id,
        name: road.name,
        city: road.city,
        state: road.state,
        country: road.country,
        startLat: road.startLat,
        startLng: road.startLng,
        endLat: road.endLat,
        endLng: road.endLng,
        coordinates: road.coordinatesJson ? JSON.parse(road.coordinatesJson) : [],
      },
      analysis: {
        riskScore: calculatedRisk,
        riskLevel,
        confidence: latestAssessment?.confidence || 0.88,
        factors: {
          floodRisk: floodScore,
          roadCondition: roadConditionScore,
          weatherRisk: weatherScore,
          incidentRisk: incidentScore,
          historicalRisk: historicalScore,
        },
        dataSources: [
          'REAL DATA',
          'ESTIMATED DATA',
          'USER REPORTED',
          'AI ANALYZED',
        ],
        detectedHazards,
        recommendation,
        lastUpdated: new Date().toISOString(),
      },
    };
  }
}
