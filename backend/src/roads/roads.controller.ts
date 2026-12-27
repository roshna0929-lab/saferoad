import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { RoadsService } from './roads.service';
import { AnalyzeRoadDto } from './dto/analyze-road.dto';

@Controller('roads')
export class RoadsController {
  constructor(private readonly roadsService: RoadsService) {}

  @Get()
  async findAll(
    @Query('search') search?: string,
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
  ) {
    const latitude = lat ? parseFloat(lat) : undefined;
    const longitude = lng ? parseFloat(lng) : undefined;
    return this.roadsService.findAll(search, latitude, longitude);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.roadsService.findOne(id);
  }

  @Post('analyze')
  async analyze(@Body() dto: AnalyzeRoadDto) {
    return this.roadsService.analyze(dto);
  }
}
