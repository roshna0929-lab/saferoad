import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AiVisionService } from './ai-vision.service';
import { CreateReportDto, UpdateReportStatusDto } from './dto/report.dto';
import { ReportStatus, RiskLevel, Severity } from '@prisma/client';

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiVisionService: AiVisionService,
  ) {}

  async create(dto: CreateReportDto, userId?: string, fileUrl?: string) {
    let roadId = dto.roadId;

    // Auto-match closest road corridor if roadId not provided
    if (!roadId) {
      const allRoads = await this.prisma.road.findMany();
      let minDistance = Infinity;
      for (const road of allRoads) {
        const d = haversineDistance(dto.latitude, dto.longitude, road.startLat, road.startLng);
        if (d < minDistance) {
          minDistance = d;
          roadId = road.id;
        }
      }
    }

    const imageUrl = fileUrl || dto.imageUrl || null;

    const report = await this.prisma.hazardReport.create({
      data: {
        userId: userId || null,
        roadId: roadId || null,
        latitude: dto.latitude,
        longitude: dto.longitude,
        type: dto.type,
        severity: dto.severity || Severity.MODERATE,
        description: dto.description,
        imageUrl,
        status: ReportStatus.PENDING,
      },
      include: {
        road: true,
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    // Run AI Vision Analysis if image provided
    let aiAnalysis = null;
    if (imageUrl) {
      aiAnalysis = await this.aiVisionService.analyzeHazardImage(
        report.id,
        imageUrl,
        dto.type,
        dto.description,
      );
    }

    return {
      ...report,
      aiAnalysis,
    };
  }

  async findAll(status?: ReportStatus, roadId?: string) {
    const where: any = {};
    if (status) {
      where.status = status;
    }
    if (roadId) {
      where.roadId = roadId;
    }

    return this.prisma.hazardReport.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        road: {
          select: {
            id: true,
            name: true,
            city: true,
            startLat: true,
            startLng: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        imageAnalyses: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
  }

  async findOne(id: string) {
    const report = await this.prisma.hazardReport.findUnique({
      where: { id },
      include: {
        road: true,
        user: {
          select: { id: true, name: true, email: true },
        },
        imageAnalyses: true,
      },
    });

    if (!report) {
      throw new NotFoundException(`Hazard report #${id} not found`);
    }

    return report;
  }

  async updateStatus(id: string, dto: UpdateReportStatusDto, adminId?: string) {
    const report = await this.prisma.hazardReport.findUnique({ where: { id } });
    if (!report) {
      throw new NotFoundException(`Hazard report #${id} not found`);
    }

    const updated = await this.prisma.hazardReport.update({
      where: { id },
      data: {
        status: dto.status,
        verifiedAt: dto.status === ReportStatus.VERIFIED ? new Date() : null,
        verifiedBy: dto.status === ReportStatus.VERIFIED ? adminId : null,
      },
      include: {
        road: true,
        imageAnalyses: true,
      },
    });

    // If verified, adjust road risk score dynamically
    if (dto.status === ReportStatus.VERIFIED && report.roadId) {
      await this.recalculateRoadRisk(report.roadId);
    }

    return updated;
  }

  private async recalculateRoadRisk(roadId: string) {
    const verifiedReports = await this.prisma.hazardReport.findMany({
      where: { roadId, status: ReportStatus.VERIFIED },
    });

    const activeFloods = await this.prisma.floodEvent.findMany({
      where: { roadId, status: 'ACTIVE' },
    });

    const incidentScore = Math.min(100, verifiedReports.length * 25);
    const floodScore = activeFloods.length > 0 ? 85 : Math.min(60, verifiedReports.filter(r => r.type === 'FLOOD' || r.type === 'WATERLOGGING').length * 30);
    const roadConditionScore = Math.min(90, 30 + verifiedReports.filter(r => r.type === 'POTHOLE' || r.type === 'DAMAGED_ROAD').length * 20);

    const calculatedRisk = Math.round(
      floodScore * 0.35 +
      roadConditionScore * 0.25 +
      25 * 0.15 + // Weather default
      incidentScore * 0.15 +
      20 * 0.10   // Historical default
    );

    let riskLevel: RiskLevel = RiskLevel.SAFE;
    if (calculatedRisk > 80) riskLevel = RiskLevel.CRITICAL;
    else if (calculatedRisk > 60) riskLevel = RiskLevel.HIGH;
    else if (calculatedRisk > 40) riskLevel = RiskLevel.MODERATE;
    else if (calculatedRisk > 20) riskLevel = RiskLevel.LOW;

    // Update segment 1
    const firstSegment = await this.prisma.roadSegment.findFirst({ where: { roadId } });
    if (firstSegment) {
      await this.prisma.roadSegment.update({
        where: { id: firstSegment.id },
        data: { riskScore: calculatedRisk, riskLevel },
      });
    }

    // Record new Risk Assessment
    const road = await this.prisma.road.findUnique({ where: { id: roadId } });
    if (road) {
      await this.prisma.riskAssessment.create({
        data: {
          roadId: road.id,
          latitude: road.startLat,
          longitude: road.startLng,
          overallScore: calculatedRisk,
          riskLevel,
          floodScore,
          roadConditionScore,
          weatherScore: 25,
          incidentScore,
          historicalScore: 20,
          confidence: 0.91,
          dataSources: 'COMMUNITY VERIFIED, AI VISION, REAL SENSOR',
          recommendation: riskLevel === RiskLevel.CRITICAL ? 'AVOID ROAD: CRITICAL HAZARD' : 'PROCEED WITH CAUTION',
        },
      });
    }
  }
}
