import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealth(): string {
    return 'iTrackSafe Extractor - Servidor Online';
  }
}
