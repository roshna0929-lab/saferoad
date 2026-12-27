import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Role, Severity } from '@prisma/client';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  async getStats() {
    return this.adminService.getStats();
  }

  @Get('reports')
  async getReports() {
    return this.adminService.getReports();
  }

  @Post('reports/:id/verify')
  async verifyReport(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.adminService.verifyReport(id, adminId);
  }

  @Post('reports/:id/reject')
  async rejectReport(@Param('id') id: string) {
    return this.adminService.rejectReport(id);
  }

  @Post('floods')
  async createFloodAlert(
    @Body()
    dto: {
      roadId?: string;
      latitude: number;
      longitude: number;
      severity: Severity;
      description: string;
    },
  ) {
    return this.adminService.createFloodAlert(dto);
  }

  @Post('floods/:id/resolve')
  async resolveFloodAlert(@Param('id') id: string) {
    return this.adminService.resolveFloodAlert(id);
  }
}
