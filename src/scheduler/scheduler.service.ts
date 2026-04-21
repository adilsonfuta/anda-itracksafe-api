import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DevicesService } from 'src/devices/devices.service';
import { ItracksafeProcessor } from 'src/itracksafe/itracksafe.processor';

@Injectable()
export class SchedulerService implements OnModuleInit {
  private readonly logger = new Logger(SchedulerService.name);
  private deviceIds: string[] = [];

  constructor(
    private readonly itracksafeProcessor: ItracksafeProcessor,
    private readonly devicesService: DevicesService,
    private readonly configservice: ConfigService,
  ) {


    
  }

  async onModuleInit(): Promise<void> {
    if (!this.isSchedulerEnabled()) {
      this.logger.log('Scheduler desativado por configuracao');
      return;
    }

    this.logger.log('Inicializando scheduler e sincronizando devices...');
    await this.refreshDeviceIds();
    this.logger.log(
      `Scheduler inicializado com ${this.deviceIds.length} device(s) disponivel(is)`,
    );
    if (this.shouldRunOnBootstrap()) {
      void this.HandleDailyExtraction().catch((error) => {
        this.logger.error(`Falha na extracao inicial: ${error}`);
      });
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_1AM)
  async HandleDailyExtraction(): Promise<void> {
    if (!this.isSchedulerEnabled()) {
      return;
    }

    this.logger.log('Iniciando extracao diaria agendada ...');
    await this.refreshDeviceIds();

    const endDate = new Date();
    endDate.setHours(0, 0, 0, 0);

    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - 1);

    if (this.deviceIds.length === 0) {
      this.logger.warn('Nenhum deviceId disponivel no devices.json. Extracao ignorada.');
      return;
    }

    this.logger.log(
      `Extraindo dados de ${this.deviceIds.length} device(s) usando src/devices/devices.json`,
    );

    await this.itracksafeProcessor.processExtrationForDevices(
      this.deviceIds,
      startDate,
      endDate,
    );

    this.logger.log('Extracao diaria concluida');
  }

  async runHistoricalExtraction(
    devicedIds: string[],
    startDate: Date,
    endDate: Date,
  ): Promise<void> {
    
    this.logger.log(
      `Iniciando extracao historica de ${startDate.toISOString()} a ${endDate.toISOString()}`,
    );
    await this.itracksafeProcessor.processExtrationForDevices(
      devicedIds,
      startDate,
      endDate,
    );
    this.logger.log(
      `Finalizando extracao historica (data final ${endDate.toISOString()})`,
    );
  }

  private async refreshDeviceIds(): Promise<void> {
    const username = this.configservice.get<string>('ITRACKSAFE_USER');

    if (!username) {
      throw new Error('ITRACKSAFE_USER nao configurado');
    }

    this.logger.log('Validando lista de devices no arquivo local e na API...');
    this.deviceIds = await this.devicesService.getDeviceIds(username);
    this.logger.log(`Lista de devices carregada com ${this.deviceIds.length} item(ns)`);
  }

  private isSchedulerEnabled(): boolean {
    const rawValue = this.configservice.get<string>('SCHEDULER_ENABLED', 'true');
    return !['false', '0', 'no', 'off'].includes(rawValue.trim().toLowerCase());
  }

  private shouldRunOnBootstrap(): boolean {
    const rawValue = this.configservice.get<string>('RUN_EXTRACTION_ON_BOOT', 'true');
    return !['false', '0', 'no', 'off'].includes(rawValue.trim().toLowerCase());
  }
}
