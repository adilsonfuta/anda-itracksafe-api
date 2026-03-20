import { Module } from '@nestjs/common';
import { ItracksafeService } from './itracksafe.service';

@Module({
  imports: [],
  providers: [ItracksafeService],
  controllers: [],
  exports: [ItracksafeService],
})
export class ItracksafeModule { }
