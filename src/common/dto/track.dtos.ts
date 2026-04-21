import { IsOptional, IsNumber, IsString } from 'class-validator';

export class TrackDTO {
  @IsOptional()
  @IsString()
  updateTime?: string;

  @IsOptional()
  @IsNumber()
  speed?: number;

  @IsOptional()
  @IsNumber()
  totalMileage?: number;

  @IsOptional()
  @IsString()
  travelTime?: string;

  @IsOptional()
  @IsString()
  accStatus?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  alarm?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  locType?: string;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsString()
  direction?: string;

  @IsOptional()
  @IsString()
  startTime?: string;

  @IsOptional()
  @IsString()
  endTime?: string;

  // Métodos para valores seguros
  getSafeUpdateTime(): string {
    return this.updateTime || new Date().toISOString();
  }

  getSafeSpeed(): number {
    return this.speed || 0;
  }

  getSafeTotalMileage(): number {
    return this.totalMileage || 0;
  }

  getSafeAccStatus(): string {
    const acc = (this.accStatus || 'OFF').toUpperCase();
    return acc === 'ON' || acc === '1' ? 'ON' : 'OFF';
  }

  getSafeLongitude(): number {
    return this.longitude || 0;
  }

  getSafeLatitude(): number {
    return this.latitude || 0;
  }

  getSafeDirection(): string {
    return this.direction || 'Unknown';
  }

  getSafeLocType(): string {
    return this.locType || 'unknown';
  }

  getUniqueKey(): string {
        return `${this.latitude}_${this.longitude}_${this.updateTime}`
    }
}