import { Module } from '@nestjs/common';
import { ItracksafeService } from './itracksafe.service';
import { HttpModule } from '@nestjs/axios';
import { ItracksafeProcessor } from './itracksafe.processor';
import { ExportModule } from 'src/export/export.module';

@Module({
  imports: [HttpModule, ExportModule],
  providers: [ItracksafeService, ItracksafeProcessor],
  controllers: [],
  exports: [ItracksafeService, ItracksafeProcessor],
})
export class ItracksafeModule { }
