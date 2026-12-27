import { PrismaClient, Role, RiskLevel, Severity, HazardType, ReportStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Safe Roads database...');

  // 1. Clean existing records (in reverse dependency order)
  await prisma.imageAnalysis.deleteMany();
  await prisma.hazardReport.deleteMany();
  await prisma.floodEvent.deleteMany();
  await prisma.riskAssessment.deleteMany();
  await prisma.roadSegment.deleteMany();
  await prisma.routeAnalysis.deleteMany();
  await prisma.road.deleteMany();
  await prisma.user.deleteMany();

  // 2. Create default Admin and User
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const userPasswordHash = await bcrypt.hash('User@123', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@saferoads.org',
      passwordHash: adminPasswordHash,
      name: 'Safe Roads Administrator',
      role: Role.ADMIN,
    },
  });

  const normalUser = await prisma.user.create({
    data: {
      email: 'user@saferoads.org',
      passwordHash: userPasswordHash,
      name: 'Rajesh Kumar',
      role: Role.USER,
    },
  });

  console.log(`Created admin: ${admin.email} and user: ${normalUser.email}`);

  // 3. Create Roads in Chennai
  // Road 1: Anna Salai (Mount Road) - Arterial Road
  const annaSalai = await prisma.road.create({
    data: {
      name: 'Anna Salai (Mount Road)',
      city: 'Chennai',
      state: 'Tamil Nadu',
      country: 'India',
      startLat: 13.0827,
      startLng: 80.2707,
      endLat: 13.0102,
      endLng: 80.2158,
      coordinatesJson: JSON.stringify([
        [13.0827, 80.2707],
        [13.0694, 80.2612],
        [13.0528, 80.2505],
        [13.0336, 80.2312],
        [13.0102, 80.2158],
      ]),
      segments: {
        create: [
          {
            segmentIndex: 1,
            startLat: 13.0827,
            startLng: 80.2707,
            endLat: 13.0694,
            endLng: 80.2612,
            surfaceType: 'Asphalt',
            laneCount: 6,
            riskScore: 24,
            riskLevel: RiskLevel.LOW,
          },
          {
            segmentIndex: 2,
            startLat: 13.0694,
            startLng: 80.2612,
            endLat: 13.0528,
            endLng: 80.2505,
            surfaceType: 'Asphalt',
            laneCount: 6,
            riskScore: 32,
            riskLevel: RiskLevel.LOW,
          },
          {
            segmentIndex: 3,
            startLat: 13.0528,
            startLng: 80.2505,
            endLat: 13.0336,
            endLng: 80.2312,
            surfaceType: 'Asphalt',
            laneCount: 4,
            riskScore: 48,
            riskLevel: RiskLevel.MODERATE,
          },
        ],
      },
    },
  });

  // Road 2: Poonamallee High Road (NH 48 entry)
  const poonamalleeRd = await prisma.road.create({
    data: {
      name: 'Poonamallee High Road',
      city: 'Chennai',
      state: 'Tamil Nadu',
      country: 'India',
      startLat: 13.0827,
      startLng: 80.2707,
      endLat: 13.0768,
      endLng: 80.2144,
      coordinatesJson: JSON.stringify([
        [13.0827, 80.2707],
        [13.0811, 80.2536],
        [13.0789, 80.2321],
        [13.0768, 80.2144],
      ]),
      segments: {
        create: [
          {
            segmentIndex: 1,
            startLat: 13.0827,
            startLng: 80.2707,
            endLat: 13.0811,
            endLng: 80.2536,
            surfaceType: 'Asphalt',
            laneCount: 4,
            riskScore: 68,
            riskLevel: RiskLevel.HIGH,
          },
        ],
      },
    },
  });

  // Road 3: Kamarajar Salai (Marina Coastal Road)
  const kamarajarSalai = await prisma.road.create({
    data: {
      name: 'Kamarajar Salai (Marina Beach Road)',
      city: 'Chennai',
      state: 'Tamil Nadu',
      country: 'India',
      startLat: 13.0838,
      startLng: 80.2831,
      endLat: 13.0345,
      endLng: 80.2798,
      coordinatesJson: JSON.stringify([
        [13.0838, 80.2831],
        [13.0642, 80.2825],
        [13.0489, 80.2812],
        [13.0345, 80.2798],
      ]),
      segments: {
        create: [
          {
            segmentIndex: 1,
            startLat: 13.0838,
            startLng: 80.2831,
            endLat: 13.0642,
            endLng: 80.2825,
            surfaceType: 'Asphalt',
            laneCount: 4,
            riskScore: 16,
            riskLevel: RiskLevel.SAFE,
          },
        ],
      },
    },
  });

  // Road 4: Velachery Main Road (Known flood-prone low-lying basin)
  const velacheryRd = await prisma.road.create({
    data: {
      name: 'Velachery Main Road',
      city: 'Chennai',
      state: 'Tamil Nadu',
      country: 'India',
      startLat: 12.9815,
      startLng: 80.218,
      endLat: 12.9654,
      endLng: 80.2198,
      coordinatesJson: JSON.stringify([
        [12.9815, 80.218],
        [12.9732, 80.2191],
        [12.9654, 80.2198],
      ]),
      segments: {
        create: [
          {
            segmentIndex: 1,
            startLat: 12.9815,
            startLng: 80.218,
            endLat: 12.9732,
            endLng: 80.2191,
            surfaceType: 'Asphalt',
            laneCount: 4,
            riskScore: 84,
            riskLevel: RiskLevel.CRITICAL,
          },
        ],
      },
    },
  });

  // 4. Create Flood Events
  await prisma.floodEvent.create({
    data: {
      roadId: velacheryRd.id,
      latitude: 12.9732,
      longitude: 80.2191,
      severity: Severity.CRITICAL,
      waterloggingDetected: true,
      status: 'ACTIVE',
      confidence: 0.92,
      dataSource: 'HISTORICAL & SENSOR',
      description: 'Severe waterlogging near Velachery lake overflow zone. Water depth ~ 2.5 feet.',
    },
  });

  await prisma.floodEvent.create({
    data: {
      roadId: poonamalleeRd.id,
      latitude: 13.0811,
      longitude: 80.2536,
      severity: Severity.HIGH,
      waterloggingDetected: true,
      status: 'MONITORED',
      confidence: 0.78,
      dataSource: 'AI ANALYZED',
      description: 'Moderate standing water at EVR Periyar Salai subway approach.',
    },
  });

  // 5. Create Hazard Reports
  const report1 = await prisma.hazardReport.create({
    data: {
      userId: normalUser.id,
      roadId: poonamalleeRd.id,
      latitude: 13.0811,
      longitude: 80.2536,
      type: HazardType.WATERLOGGING,
      severity: Severity.HIGH,
      description: 'Water accumulation under railway underpass after overnight rainfall. Slow traffic.',
      imageUrl: 'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&w=800&q=80',
      status: ReportStatus.VERIFIED,
      verifiedBy: admin.id,
      verifiedAt: new Date(),
    },
  });

  await prisma.imageAnalysis.create({
    data: {
      reportId: report1.id,
      imageUrl: report1.imageUrl!,
      overallSeverity: Severity.HIGH,
      hazardsJson: JSON.stringify([
        { type: 'waterlogging', confidence: 0.94, severity: 'HIGH' },
        { type: 'poor_visibility', confidence: 0.81, severity: 'MODERATE' },
      ]),
      provider: 'DEMO / MOCK ANALYSIS',
      isMock: true,
    },
  });

  const report2 = await prisma.hazardReport.create({
    data: {
      userId: normalUser.id,
      roadId: annaSalai.id,
      latitude: 13.0528,
      longitude: 80.2505,
      type: HazardType.POTHOLE,
      severity: Severity.MODERATE,
      description: 'Cluster of deep potholes on northbound bus lane near Thousand Lights.',
      imageUrl: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=800&q=80',
      status: ReportStatus.VERIFIED,
      verifiedBy: admin.id,
      verifiedAt: new Date(),
    },
  });

  const report3 = await prisma.hazardReport.create({
    data: {
      userId: normalUser.id,
      roadId: velacheryRd.id,
      latitude: 12.9815,
      longitude: 80.218,
      type: HazardType.FLOOD,
      severity: Severity.CRITICAL,
      description: 'Severe stormwater runoff overflowing curb. Small vehicles turning back.',
      imageUrl: 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=800&q=80',
      status: ReportStatus.PENDING,
    },
  });

  // 6. Create Baseline Risk Assessments
  await prisma.riskAssessment.create({
    data: {
      roadId: annaSalai.id,
      latitude: 13.0694,
      longitude: 80.2612,
      overallScore: 32,
      riskLevel: RiskLevel.LOW,
      floodScore: 20,
      roadConditionScore: 35,
      weatherScore: 30,
      incidentScore: 40,
      historicalScore: 25,
      confidence: 0.88,
      dataSources: 'AI ANALYZED, ESTIMATED DATA, USER REPORTED',
      recommendation: 'SAFE TO TRAVEL',
      hazardsJson: JSON.stringify([
        { type: 'No major flooding detected', severity: 'SAFE' },
        { type: 'Minor road damage', severity: 'LOW' },
      ]),
    },
  });

  await prisma.riskAssessment.create({
    data: {
      roadId: velacheryRd.id,
      latitude: 12.9732,
      longitude: 80.2191,
      overallScore: 84,
      riskLevel: RiskLevel.CRITICAL,
      floodScore: 92,
      roadConditionScore: 78,
      weatherScore: 85,
      incidentScore: 90,
      historicalScore: 75,
      confidence: 0.94,
      dataSources: 'HISTORICAL DATA, USER REPORTED, AI ANALYZED',
      recommendation: 'AVOID THIS ROAD — CRITICAL FLOOD & ROAD HAZARD',
      hazardsJson: JSON.stringify([
        { type: 'Severe waterlogging and flooding', severity: 'CRITICAL' },
        { type: 'Heavy road surface degradation', severity: 'HIGH' },
      ]),
    },
  });

  console.log('Safe Roads seed data successfully applied!');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
