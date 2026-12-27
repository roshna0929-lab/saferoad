import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ReportStatus, RiskLevel, Severity } from '@prisma/client';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats() {
    const [
      totalReports,
      pendingReports,
      verifiedReports,
      rejectedReports,
      totalRoads,
      criticalRoadSegments,
      activeFloodEvents,
      totalUsers,
    ] = await Promise.all([
      this.prisma.hazardReport.count(),
      this.prisma.hazardReport.count({ where: { status: ReportStatus.PENDING } }),
      this.prisma.hazardReport.count({ where: { status: ReportStatus.VERIFIED } }),
      this.prisma.hazardReport.count({ where: { status: ReportStatus.REJECTED } }),
      this.prisma.road.count(),
      this.prisma.roadSegment.count({ where: { riskLevel: { in: [RiskLevel.HIGH, RiskLevel.CRITICAL] } } }),
      this.prisma.floodEvent.count({ where: { status: 'ACTIVE' } }),
      this.prisma.user.count(),
    ]);

    return {
      totalReports,
      pendingReports,
      verifiedReports,
      rejectedReports,
      totalRoads,
      highRiskRoads: criticalRoadSegments,
      activeFloodEvents,
      totalUsers,
    };
  }

  async getReports() {
    return this.prisma.hazardReport.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        road: {
          select: { id: true, name: true, city: true },
        },
        user: {
          select: { id: true, name: true, email: true },
        },
        imageAnalyses: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
  }

  async verifyReport(id: string, adminId?: string) {
    const report = await this.prisma.hazardReport.findUnique({ where: { id } });
    if (!report) {
      throw new NotFoundException(`Report #${id} not found`);
    }

    const updated = await this.prisma.hazardReport.update({
      where: { id },
      data: {
        status: ReportStatus.VERIFIED,
        verifiedAt: new Date(),
        verifiedBy: adminId || null,
      },
      include: {
        road: true,
        imageAnalyses: true,
      },
    });

    // Recalculate road risk
    if (report.roadId) {
      await this.recalculateRoadRisk(report.roadId);
    }

    return updated;
  }

  async rejectReport(id: string) {
    const report = await this.prisma.hazardReport.findUnique({ where: { id } });
    if (!report) {
      throw new NotFoundException(`Report #${id} not found`);
    }

    return this.prisma.hazardReport.update({
      where: { id },
      data: {
        status: ReportStatus.REJECTED,
      },
    });
  }

  async createFloodAlert(data: {
    roadId?: string;
    latitude: number;
    longitude: number;
    severity: Severity;
    description: string;
  }) {
    const flood = await this.prisma.floodEvent.create({
      data: {
        roadId: data.roadId || null,
        latitude: data.latitude,
        longitude: data.longitude,
        severity: data.severity,
        waterloggingDetected: true,
        status: 'ACTIVE',
        confidence: 0.95,
        dataSource: 'ADMIN DECLARED EMERGENCY',
        description: data.description,
      },
    });

    if (data.roadId) {
      await this.recalculateRoadRisk(data.roadId);
    }

    return flood;
  }

  async resolveFloodAlert(id: string) {
    const flood = await this.prisma.floodEvent.findUnique({ where: { id } });
    if (!flood) {
      throw new NotFoundException(`Flood event #${id} not found`);
    }

    const updated = await this.prisma.floodEvent.update({
      where: { id },
      data: { status: 'RESOLVED' },
    });

    if (flood.roadId) {
      await this.recalculateRoadRisk(flood.roadId);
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
      25 * 0.15 +
      incidentScore * 0.15 +
      20 * 0.10
    );

    let riskLevel: RiskLevel = RiskLevel.SAFE;
    if (calculatedRisk > 80) riskLevel = RiskLevel.CRITICAL;
    else if (calculatedRisk > 60) riskLevel = RiskLevel.HIGH;
    else if (calculatedRisk > 40) riskLevel = RiskLevel.MODERATE;
    else if (calculatedRisk > 20) riskLevel = RiskLevel.LOW;

    const firstSegment = await this.prisma.roadSegment.findFirst({ where: { roadId } });
    if (firstSegment) {
      await this.prisma.roadSegment.update({
        where: { id: firstSegment.id },
        data: { riskScore: calculatedRisk, riskLevel },
      });
    }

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
          confidence: 0.93,
          dataSources: 'ADMIN VERIFIED INCIDENT, AI MULTI-SENSOR',
          recommendation: riskLevel === RiskLevel.CRITICAL ? 'DANGER: AVOID ROAD' : 'PROCEED WITH CAUTION',
        },
      });
    }
  }
}
