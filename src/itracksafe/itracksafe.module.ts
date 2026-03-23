import { Module } from '@nestjs/common';
import { ItracksafeService } from './itracksafe.service';
import { HttpModule } from '@nestjs/axios';
import { ItracksafeProcessor } from './itracksafe.processor';

@Module({
  imports: [HttpModule],
  providers: [ItracksafeService],
  controllers: [],
  exports: [ItracksafeService],
})
export class ItracksafeModule { }
