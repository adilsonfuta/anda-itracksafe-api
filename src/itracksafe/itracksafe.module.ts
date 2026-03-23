import { Module } from '@nestjs/common';
import { ItracksafeService } from './itracksafe.service';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [HttpModule],
  providers: [ItracksafeService],
  controllers: [],
  exports: [ItracksafeService],
})
export class ItracksafeModule { }
