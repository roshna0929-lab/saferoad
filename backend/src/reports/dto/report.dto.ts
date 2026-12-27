import { IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { HazardType, Severity, ReportStatus } from '@prisma/client';

export class CreateReportDto {
  @IsEnum(HazardType)
  type: HazardType;

  @IsEnum(Severity)
  @IsOptional()
  severity?: Severity;

  @Type(() => Number)
  @IsNumber()
  latitude: number;

  @Type(() => Number)
  @IsNumber()
  longitude: number;

  @IsString()
  description: string;

  @IsOptional()
  @IsString()
  roadId?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;
}

export class UpdateReportStatusDto {
  @IsEnum(ReportStatus)
  status: ReportStatus;
}
