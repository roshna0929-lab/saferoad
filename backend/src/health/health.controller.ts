import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    let dbStatus = 'disconnected';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      dbStatus = 'connected';
    } catch (e) {
      dbStatus = `error: ${(e as Error).message}`;
    }

    return {
      status: 'ok',
      service: 'Safe Roads AI Safety & Flood Risk API',
      database: dbStatus,
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    };
  }
}
