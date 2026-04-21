import { Test, TestingModule } from '@nestjs/testing';
import { ExportService } from './export.service';
import { TrackDTO } from '../common/dto/track.dtos';
import * as fs from 'fs';
import * as path from 'path';

jest.mock('fs');
jest.mock('csv-writer', () => ({
  createObjectCsvWriter: jest.fn().mockReturnValue({
    writeRecords: jest.fn().mockResolvedValue(undefined),
  }),
}));

const mockCsvWriter = require('csv-writer').createObjectCsvWriter;

describe('ExportService', () => {
  let service: ExportService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [ExportService],
    }).compile();

    service = module.get<ExportService>(ExportService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getFilePath', () => {
    it('should create directory and return file path', () => {
      const deviceId = 'device1';
      const date = new Date('2023-01-01');
      const expectedPath = path.join(
        process.cwd(),
        'exports',
        '2023-01-01',
        'device1.csv',
      );

      (fs.existsSync as jest.Mock).mockReturnValue(false);

      const result = service.getFilePath(deviceId, date);

      expect(result).toBe(expectedPath);
      expect(fs.mkdirSync).toHaveBeenCalledWith(
        path.join(process.cwd(), 'exports', '2023-01-01'),
        { recursive: true },
      );
    });
  });

  describe('writeBatch', () => {
    it('should not write if dataBatch is empty', async () => {
      await service.writeBatch('path', []);

      expect(mockCsvWriter).not.toHaveBeenCalled();
    });

    it('should write records to csv', async () => {
      const dataBatch: TrackDTO[] = [
        {
          updateTime: '2023-01-01',
          speed: 50,
          totalMileage: 100,
          travelTime: '1h',
          accStatus: 'ON',
          address: 'addr',
          alarm: 'none',
          status: 'ok',
          locType: 'gps',
          longitude: 10,
          latitude: 20,
          direction: 'N',
          startTime: 'start',
          endTime: 'end',
        } as TrackDTO,
      ];

      (fs.existsSync as jest.Mock).mockReturnValue(false);

      await service.writeBatch('path', dataBatch);

      expect(mockCsvWriter).toHaveBeenCalledWith({
        path: 'path',
        header: expect.any(Array),
        append: false,
        alwaysQuote: true,
      });
      expect(mockCsvWriter().writeRecords).toHaveBeenCalled();
    });
  });

  describe('getDeviceStats', () => {
    it('should return zero if base path does not exist', async () => {
      (fs.existsSync as jest.Mock).mockReturnValue(false);

      const result = await service.getDeviceStats('device1');

      expect(result).toEqual({ totalFiles: 0, totalSize: 0 });
    });

    it('should calculate stats for existing files', async () => {
      (fs.existsSync as jest.Mock)
        .mockReturnValueOnce(true) // base path
        .mockReturnValueOnce(true) // file exists
        .mockReturnValue(false); // others

      (fs.readdirSync as jest.Mock).mockReturnValue([
        { name: '2023-01-01', isDirectory: () => true },
      ]);

      (fs.statSync as jest.Mock).mockReturnValue({ size: 100 });

      const result = await service.getDeviceStats('device1');

      expect(result).toEqual({ totalFiles: 1, totalSize: 100 });
    });
  });
});