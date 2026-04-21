import { Test, TestingModule } from '@nestjs/testing';
import { SchedulerService } from './scheduler.service';
import { ConfigService } from '@nestjs/config';
import { DevicesService } from '../devices/devices.service';
import { ItracksafeProcessor } from '../itracksafe/itracksafe.processor';

jest.mock('p-limit');

const mockConfigService = {
  get: jest.fn(),
};

const mockDevicesService = {
  getDeviceIds: jest.fn(),
};

const mockItracksafeProcessor = {
  processExtrationForDevices: jest.fn(),
};

describe('SchedulerService', () => {
  let service: SchedulerService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SchedulerService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: DevicesService,
          useValue: mockDevicesService,
        },
        {
          provide: ItracksafeProcessor,
          useValue: mockItracksafeProcessor,
        },
      ],
    }).compile();

    service = module.get<SchedulerService>(SchedulerService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('onModuleInit', () => {
    it('should skip if scheduler disabled', async () => {
      mockConfigService.get.mockReturnValue('false');

      await service.onModuleInit();

      expect(mockDevicesService.getDeviceIds).not.toHaveBeenCalled();
    });

    it('should initialize and run extraction if enabled', async () => {
      mockConfigService.get
        .mockReturnValueOnce('true') // SCHEDULER_ENABLED
        .mockReturnValueOnce('user') // ITRACKSAFE_USER
        .mockReturnValueOnce('true'); // RUN_EXTRACTION_ON_BOOT

      mockDevicesService.getDeviceIds.mockResolvedValue(['device1']);
      mockItracksafeProcessor.processExtrationForDevices.mockResolvedValue(undefined);

      await service.onModuleInit();

      expect(mockDevicesService.getDeviceIds).toHaveBeenCalledWith('user');
      expect(mockItracksafeProcessor.processExtrationForDevices).toHaveBeenCalled();
    });
  });

  describe('HandleDailyExtraction', () => {
    it('should skip if scheduler disabled', async () => {
      mockConfigService.get.mockReturnValue('false');

      await service.HandleDailyExtraction();

      expect(mockDevicesService.getDeviceIds).not.toHaveBeenCalled();
    });

    it('should process extraction for devices', async () => {
      mockConfigService.get
        .mockReturnValueOnce('true') // SCHEDULER_ENABLED
        .mockReturnValueOnce('user'); // ITRACKSAFE_USER

      mockDevicesService.getDeviceIds.mockResolvedValue(['device1', 'device2']);
      mockItracksafeProcessor.processExtrationForDevices.mockResolvedValue(undefined);

      await service.HandleDailyExtraction();

      expect(mockItracksafeProcessor.processExtrationForDevices).toHaveBeenCalledWith(
        ['device1', 'device2'],
        expect.any(Date),
        expect.any(Date),
      );
    });
  });

  describe('runHistoricalExtraction', () => {
    it('should process historical extraction', async () => {
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-01-02');

      mockItracksafeProcessor.processExtrationForDevices.mockResolvedValue(undefined);

      await service.runHistoricalExtraction(['device1'], startDate, endDate);

      expect(mockItracksafeProcessor.processExtrationForDevices).toHaveBeenCalledWith(
        ['device1'],
        startDate,
        endDate,
      );
    });
  });

  describe('isSchedulerEnabled', () => {
    it('should return true by default', () => {
      mockConfigService.get.mockReturnValue('true');
      const result = (service as any).isSchedulerEnabled();
      expect(result).toBe(true);
    });

    it('should return false for disabled', () => {
      mockConfigService.get.mockReturnValue('false');
      const result = (service as any).isSchedulerEnabled();
      expect(result).toBe(false);
    });
  });

  describe('shouldRunOnBootstrap', () => {
    it('should return true by default', () => {
      mockConfigService.get.mockReturnValue('true');
      const result = (service as any).shouldRunOnBootstrap();
      expect(result).toBe(true);
    });
  });
});