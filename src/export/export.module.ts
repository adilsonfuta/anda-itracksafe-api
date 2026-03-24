import { Module } from '@nestjs/common';
import { ExportService } from './export.service';

@Module({
          imports: [],
          controllers: [],
          exports: [ExportService],
          providers: [ExportService]
          
})
export class ExportModule {}
