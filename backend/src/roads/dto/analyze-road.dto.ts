import { IsNumber, IsOptional, IsString } from 'class-validator';

export class AnalyzeRoadDto {
  @IsOptional()
  @IsString()
  roadId?: string;

  @IsOptional()
  @IsString()
  locationName?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;
}
