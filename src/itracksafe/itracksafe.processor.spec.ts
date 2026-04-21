import { Test, TestingModule } from '@nestjs/testing';
import { ItracksafeProcessor } from './itracksafe.processor';
import { ItracksafeService } from './itracksafe.service';
import { ConfigService } from '@nestjs/config';
import { TrackSink } from '../export/track-sink.interface';

jest.mock('p-limit');
jest.mock('../helper/direction.helper');

const mockItracksafeService = {
  getTrackHistory: jest.fn(),
};

const mockConfigService = {
  get: jest.fn(),
};

const mockTrackSink = {
  writeBatch: jest.fn(),
};

describe('ItracksafeProcessor', () => {
  let processor: ItracksafeProcessor;

  beforeEach(async () => {
    jest.clearAllMocks();

    mockConfigService.get.mockReturnValue('5'); // default values

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ItracksafeProcessor,
        {
          provide: ItracksafeService,
          useValue: mockItracksafeService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: 'TRACK_SINK',
          useValue: mockTrackSink,
        },
      ],
    }).compile();

    processor = module.get<ItracksafeProcessor>(ItracksafeProcessor);
  });

  it('should be defined', () => {
    expect(processor).toBeDefined();
  });

  describe('processExtrationForDevices', () => {
    it('should process multiple devices', async () => {
      mockItracksafeService.getTrackHistory.mockResolvedValue([]);
      mockTrackSink.writeBatch.mockResolvedValue(undefined);

      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-01-01');

      await processor.processExtrationForDevices(['device1', 'device2'], startDate, endDate);

      expect(mockItracksafeService.getTrackHistory).toHaveBeenCalledTimes(2);
    });
  });

  describe('normalizeAccStatus', () => {
    it('should normalize acc status', () => {
      expect((processor as any).normalizeAccStatus('ON')).toBe('ON');
      expect((processor as any).normalizeAccStatus('OFF')).toBe('OFF');
      expect((processor as any).normalizeAccStatus('unknown')).toBe('OFF');
    });
  });

  describe('getNumberConfig', () => {
    it('should return fallback if not set', () => {
      mockConfigService.get.mockReturnValue(undefined);
      const result = (processor as any).getNumberConfig('key', 10);
      expect(result).toBe(10);
    });

    it('should parse number', () => {
      mockConfigService.get.mockReturnValue('20');
      const result = (processor as any).getNumberConfig('key', 10);
      expect(result).toBe(20);
    });
  });

  describe('getBooleanConfig', () => {
    it('should return fallback if not set', () => {
      mockConfigService.get.mockReturnValue(undefined);
      const result = (processor as any).getBooleanConfig('key', true);
      expect(result).toBe(true);
    });

    it('should parse boolean', () => {
      mockConfigService.get.mockReturnValue('false');
      const result = (processor as any).getBooleanConfig('key', true);
      expect(result).toBe(false);
    });
  });

  describe('shouldSaveTrack', () => {
    it('should save if no last track', () => {
      const track = { updateTime: '2023-01-01T00:00:00Z' } as any;
      const result = (processor as any).shouldSaveTrack(track, null);
      expect(result).toBe(true);
    });

    it('should save if acc changed', () => {
      const current = { accStatus: 'ON', updateTime: '2023-01-01T00:00:00Z' } as any;
      const last = { accStatus: 'OFF', updateTime: '2023-01-01T00:00:00Z' } as any;
      const result = (processor as any).shouldSaveTrack(current, last);
      expect(result).toBe(true);
    });
  });

  describe('distanceMeters', () => {
    it('should calculate distance', () => {
      const a = { latitude: 0, longitude: 0 } as any;
      const b = { latitude: 1, longitude: 1 } as any;
      const result = (processor as any).distanceMeters(a, b);
      expect(result).toBeGreaterThan(0);
    });
  });

  describe('isMoving', () => {
    it('should check if moving', () => {
      const track = { speed: 5 } as any;
      const result = (processor as any).isMoving(track);
      expect(result).toBe(true);
    });
  });

  describe('getSpeedBand', () => {
    it('should return speed band', () => {
      expect((processor as any).getSpeedBand(0)).toBe('stopped');
      expect((processor as any).getSpeedBand(5)).toBe('slow');
      expect((processor as any).getSpeedBand(25)).toBe('urban');
      expect((processor as any).getSpeedBand(50)).toBe('road');
      expect((processor as any).getSpeedBand(100)).toBe('highway');
    });
  });

  describe('hasSignificantDirectionChange', () => {
    it('should check direction change', () => {
      const result = (processor as any).hasSignificantDirectionChange('North (0º)', 'East (90º)');
      expect(result).toBe(true);
    });
  });

  describe('extractDirectionDegrees', () => {
    it('should extract degrees', () => {
      expect((processor as any).extractDirectionDegrees('North (0º)')).toBe(0);
      expect((processor as any).extractDirectionDegrees('invalid')).toBe(null);
    });
  });
});