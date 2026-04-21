import { Module } from '@nestjs/common';
import { SchedulerService } from './scheduler.service';
import { ItracksafeModule } from 'src/itracksafe/itracksafe.module';
import { ConfigModule } from '@nestjs/config';
import { DevicesModule } from 'src/devices/devices.module';

@Module({
    imports: [ItracksafeModule, ConfigModule, DevicesModule],
    controllers: [],
    providers: [SchedulerService],
    exports: [SchedulerService]
})
export class SchedulerModule {}
