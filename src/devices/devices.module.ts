import { Module } from '@nestjs/common';
import { ItracksafeModule } from 'src/itracksafe/itracksafe.module';
import { DevicesService } from './devices.service';

@Module({
  imports: [ItracksafeModule],
  providers: [DevicesService],
  exports: [DevicesService],
})
export class DevicesModule {}
