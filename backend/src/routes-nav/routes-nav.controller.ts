import { Controller, Get, Post, Body } from '@nestjs/common';
import { RoutesNavService } from './routes-nav.service';
import { CalculateRouteDto } from './dto/calculate-route.dto';

@Controller('routes')
export class RoutesNavController {
  constructor(private readonly routesNavService: RoutesNavService) {}

  @Get('presets')
  getPresets() {
    return this.routesNavService.getPresets();
  }

  @Post('calculate')
  async calculate(@Body() dto: CalculateRouteDto) {
    return this.routesNavService.calculate(dto);
  }
}
