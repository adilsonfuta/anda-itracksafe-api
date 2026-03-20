import { IsNumber, IsOptional, IsString } from "class-validator";

export class TrackDTO{

    @IsString()
    updateTime: string;
    @IsNumber()
    speed: number;
    @IsNumber()
    totalMileage: number;
    @IsString() @IsOptional()
    travelTime?: string;
    @IsString() 
    accStatus: string;
    @IsString() @IsOptional()
    address?: string;
    @IsString() @IsOptional()
    alarm?: string;
    status: string;
    @IsString()
    loctype: string;
    @IsNumber() 
    longitude: number;
    @IsNumber()
    latitude: number;
    @IsString()
    direction: string;
    @IsString() @IsOptional()
    startTime?: string;
    @IsString() @IsOptional()
    endTime?: string;

    getUniqueKey(): string {
        return `${this.latitude}_${this.longitude}_${this.updateTime}`
    }
}