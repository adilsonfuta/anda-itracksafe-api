import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ItracksafeModule } from './itracksafe/itracksafe.module';
import { ExportModule } from './export/export.module';
import { SchedulerModule } from './scheduler/scheduler.module';
import { DatabaseModule } from './database/database.module';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [ItracksafeModule, ExportModule, SchedulerModule, DatabaseModule,
    ConfigModule.forRoot({
    isGlobal:true,
  })],
  controllers: [AppController],
  providers: [AppService],
  exports:[],
})
export class AppModule {}
