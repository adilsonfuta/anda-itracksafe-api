import { Module } from '@nestjs/common';
import { SchedulerService } from './scheduler.service';
import { ItracksafeModule } from 'src/itracksafe/itracksafe.module';
import { ConfigModule } from '@nestjs/config';

@Module({
    imports: [ItracksafeModule, ConfigModule],
    controllers: [],
    providers: [SchedulerService],
    exports: [SchedulerService]
})
export class SchedulerModule {}
