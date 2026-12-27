import { IsNumber, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class CalculateRouteDto {
  @Type(() => Number)
  @IsNumber()
  originLat: number;

  @Type(() => Number)
  @IsNumber()
  originLng: number;

  @IsOptional()
  @IsString()
  originName?: string;

  @Type(() => Number)
  @IsNumber()
  destLat: number;

  @Type(() => Number)
  @IsNumber()
  destLng: number;

  @IsOptional()
  @IsString()
  destName?: string;
}
