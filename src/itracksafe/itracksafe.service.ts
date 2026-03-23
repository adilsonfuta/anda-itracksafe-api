import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import * as CryptoJS from 'crypto-js';
import { IApiResponse } from 'src/common/interface/iapiresponse.interface';
import { firstValueFrom } from 'rxjs';
import { IDevice } from 'src/common/interface/idevice.interface';
import { TrackDTO } from 'src/common/dto/track.dtos';
import { ItrackRecord } from 'src/common/interface/itrackrecord.interface';
import { DirectionHelper } from 'src/helper/direction.helper';

@Injectable()
export class ItracksafeService {
private readonly Logger = new Logger(ItracksafeService.name);

private token: string | null = null;
private tokenExpire: number = 0;
private readonly baseUrl: string;
private readonly username: string;
private readonly password: string;

constructor(private readonly http: HttpService, private readonly configservice: ConfigService ){
    this.baseUrl = this.configservice.get('ITRACKSAFE_URL_BASE')!;
    this.username = this.configservice.get('ITRACKSAFE_USER')!;
    this.password = this.configservice.get('ITRACKSAFE_PASS')!;
}

private md5(value:string): string {
    return CryptoJS.MD5(value).toString(CryptoJS.enc.Hex);
}

async login(username: string, password: string): Promise<IApiResponse>{
    const body = {
        type: 'USER',
        from: 'WEB',
        username: username,
        password : this.md5(password),
        browser: 'Chrome/140.0.0.0',
    }

    const response = 
    await firstValueFrom(this.http.post<IApiResponse>(`${this.baseUrl}?=action=login`,body));

    const data = response.data;

    if(data.status!==0){
        throw new Error(`Login Failed: ${data.cause}`);
    }

    this.token = data.token!;
    this.tokenExpire = Date.now() + 23 * 60 * 60 * 1000;
    this.Logger.log('Token criado com sucesso');
    
    return data;
}

private async ensureAuth(): Promise<void>{
    if(!this.token || Date.now() > this.tokenExpire){
        await this.login(this.username, this.password);
    }
}

// <void>
async request<T=any>(action: string, body: any = {}):Promise<T>{
    await this.ensureAuth();
    const url = `${this.baseUrl}?action=${action}&token=${this.token}`;
    const response = await firstValueFrom(this.http.post<T>(url, body));
    return response.data;
}

// all method itrack request 
async getDevices(username: string): Promise<IDevice[]>{
    const data = await this.request<any>('querymonitorlist',{username});

    const devices: IDevice[] = [];

    if(data.groups){
        for(const group of data.groups){
            if(group.devices){
                devices.push(...group.devices);
            }
        }
    }

    return devices;
}

async getLastPosition(deviceIds: string[]): Promise<any>{
    return this.request('lastposition',{
        deviceids: deviceIds,
        lastquerypositiontime: 0,
    })
}

async getTracks(deviceId: string, start: string, end: string): Promise<any>{
    return this.request('querytracks',{
        deviceid: deviceId,
        starttime: start,
        endtime: end,
        timezone: 8,
    });
}

async getTrackHistory(deviceId: string, start: string, end: string): Promise<TrackDTO[]>{
    const data = await this.request<any>('querytracks',{
        deviceid: deviceId,
        starttime: start,
        endtime: end,
        timezone: 8,
    });

    const records = data.records ?? [];

    return records.map((r: ItrackRecord) => ({
        updateTime: new Date(r.updatetime).toISOString(),
        speed: r.speed,
        totalMileage: r.totaldistance || 0,
        travelTime: r.arrivedtime,
        accStatus: (r.status & 2) ? 'ON' : 'OFF',
        address: r.address ?? '',
        alarm: r.stralarmen ?? '',
        status: r.strstatusen ?? '',
        locType: r.gotsrc,
        longitude: r.callon,
        latitude: r.callat,
        direction: DirectionHelper.getDirectionWithDegree(r.course),
        startTime: new Date(r.starttime).toISOString(),
        endTime: new Date(r.endtime).toISOString(),
    }) )
}



}
