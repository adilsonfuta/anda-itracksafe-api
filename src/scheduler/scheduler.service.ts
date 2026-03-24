import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ItracksafeProcessor } from 'src/itracksafe/itracksafe.processor';
import { ItracksafeService } from 'src/itracksafe/itracksafe.service';


@Injectable()
export class SchedulerService implements OnModuleInit{

private readonly logger = new Logger(SchedulerService.name);
private readonly deviceIds: string[];

constructor(
    private readonly itracksafeProcessor: ItracksafeProcessor,
    private readonly itracksafeService: ItracksafeService,
    private  readonly configservice: ConfigService,
){
    // mudar pelo metodo devices json
    const devices = this.configservice.get('DEVICE_IDS')!;
    this.deviceIds = devices.split(',').filter(id=> id.trim().length > 0);
}

onModuleInit() { this.HandleDailyExtraction() }

@Cron(CronExpression.EVERY_DAY_AT_1AM)
async HandleDailyExtraction(){
    this.logger.log('Iniciando extracao diaria agendada ...');

    const  endDate = new Date();
    endDate.setHours(0,0,0,0);

    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate()-1);

    if (this.deviceIds.length === 0) {
        this.logger.warn('Nenhum deviceId configurado. Buscando dispositivos via API');
         try{
            
            const username = this.configservice.get('ITRACKSAFE_USER')!;
            const devices = await this.itracksafeService.getDevices(username);
            const ids = devices.map(d => d.deviceid);

            await this.itracksafeProcessor.processExtrationForDevices(ids, startDate, endDate);

         }
        catch (error) {
        this.logger.warn(`Erro na extraçao automatica: ${error.message}`);
       }

    }else{
            await this.itracksafeProcessor.processExtrationForDevices(this.deviceIds, startDate, endDate);
    }
    
    this.logger.log('Extração diária concluída');

}

async runHistoricalExtraction(devicedIds: string [], startDate: Date, endDate: Date): Promise<void>{
    this.logger.log(`Iniciando extracao historica de ${startDate.toISOString()} a ${endDate.toISOString()}`);
    await this.itracksafeProcessor.processExtrationForDevices(devicedIds,startDate,endDate);
    this.logger.log(`Finalizando extracao historica (data final ${endDate.toISOString()})`);
}


}
