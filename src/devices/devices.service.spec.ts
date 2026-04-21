import { Test, TestingModule } from '@nestjs/testing';
import { DevicesService } from './devices.service';
import { ItracksafeService } from '../itracksafe/itracksafe.service';
import * as fs from 'fs';
import * as path from 'path';

jest.mock('fs');
jest.mock('path');

const mockItracksafeService = {
  getDevices: jest.fn(),
};

describe('DevicesService', () => {
  let service: DevicesService;
  let itracksafeService: ItracksafeService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DevicesService,
        {
          provide: ItracksafeService,
          useValue: mockItracksafeService,
        },
      ],
    }).compile();

    service = module.get<DevicesService>(DevicesService);
    itracksafeService = module.get<ItracksafeService>(ItracksafeService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getDeviceIds', () => {
    beforeEach(() => {
      delete process.env.DEVICE_IDS;
      delete process.env.DEVICE_CACHE_ENABLED;
    });

    it('should return static device IDs if configured', async () => {
      process.env.DEVICE_IDS = 'device1, device2';

      const result = await service.getDeviceIds('username');

      expect(result).toEqual(['device1', 'device2']);
      expect(mockItracksafeService.getDevices).not.toHaveBeenCalled();
    });

    it('should fetch from API if cache disabled', async () => {
      process.env.DEVICE_CACHE_ENABLED = 'false';
      mockItracksafeService.getDevices.mockResolvedValue([
        { deviceid: 'device1' },
        { deviceid: 'device2' },
      ]);

      const result = await service.getDeviceIds('username');

      expect(result).toEqual(['device1', 'device2']);
      expect(mockItracksafeService.getDevices).toHaveBeenCalledWith('username');
    });

    it('should use cached devices if no changes', async () => {
      process.env.DEVICE_CACHE_ENABLED = 'true';
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (fs.readFileSync as jest.Mock).mockReturnValue(
        JSON.stringify({ deviceIds: ['device1', 'device2'] }),
      );
      mockItracksafeService.getDevices.mockResolvedValue([
        { deviceid: 'device1' },
        { deviceid: 'device2' },
      ]);

      const result = await service.getDeviceIds('username');

      expect(result).toEqual(['device1', 'device2']);
      expect(mockItracksafeService.getDevices).toHaveBeenCalledWith('username');
      expect(fs.writeFileSync).not.toHaveBeenCalled();
    });

    it('should update cache if devices changed', async () => {
      process.env.DEVICE_CACHE_ENABLED = 'true';
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (fs.readFileSync as jest.Mock).mockReturnValue(
        JSON.stringify({ deviceIds: ['device1'] }),
      );
      mockItracksafeService.getDevices.mockResolvedValue([
        { deviceid: 'device1' },
        { deviceid: 'device2' },
      ]);

      const result = await service.getDeviceIds('username');

      expect(result).toEqual(['device1', 'device2']);
      expect(fs.writeFileSync).toHaveBeenCalled();
    });
  });

  describe('getConfiguredDeviceIds', () => {
    it('should parse DEVICE_IDS env var', () => {
      process.env.DEVICE_IDS = ' device1 , device2 , ';

      const result = (service as any).getConfiguredDeviceIds();

      expect(result).toEqual(['device1', 'device2']);
    });
  });

  describe('isCacheEnabled', () => {
    it('should return true by default', () => {
      const result = (service as any).isCacheEnabled();
      expect(result).toBe(true);
    });

    it('should return false for disabled values', () => {
      process.env.DEVICE_CACHE_ENABLED = 'false';
      const result = (service as any).isCacheEnabled();
      expect(result).toBe(false);
    });
  });

  describe('fetchDeviceIdsFromApi', () => {
    it('should fetch and sort device IDs', async () => {
      mockItracksafeService.getDevices.mockResolvedValue([
        { deviceid: 'device2' },
        { deviceid: 'device1' },
      ]);

      const result = await (service as any).fetchDeviceIdsFromApi('username');

      expect(result).toEqual(['device1', 'device2']);
    });
  });

  describe('readStoredDeviceIds', () => {
    it('should return empty array if file does not exist', () => {
      (fs.existsSync as jest.Mock).mockReturnValue(false);

      const result = (service as any).readStoredDeviceIds();

      expect(result).toEqual([]);
    });

    it('should read and parse file', () => {
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (fs.readFileSync as jest.Mock).mockReturnValue(
        JSON.stringify({ deviceIds: ['device1', 'device2'] }),
      );

      const result = (service as any).readStoredDeviceIds();

      expect(result).toEqual(['device1', 'device2']);
    });
  });

  describe('areSameDeviceLists', () => {
    it('should return true for identical lists', () => {
      const result = (service as any).areSameDeviceLists(
        ['a', 'b'],
        ['a', 'b'],
      );
      expect(result).toBe(true);
    });

    it('should return false for different lists', () => {
      const result = (service as any).areSameDeviceLists(
        ['a', 'b'],
        ['a', 'c'],
      );
      expect(result).toBe(false);
    });
  });
});