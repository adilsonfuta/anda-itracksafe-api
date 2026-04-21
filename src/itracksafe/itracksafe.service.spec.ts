import { Test, TestingModule } from '@nestjs/testing';
import { ItracksafeService } from './itracksafe.service';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { of } from 'rxjs';
import { DirectionHelper } from '../helper/direction.helper';

const mockHttpService = {
  post: jest.fn(),
};

const mockConfigService = {
  get: jest.fn(),
};

describe('ItracksafeService', () => {
  let service: ItracksafeService;

  beforeEach(async () => {
    jest.clearAllMocks();

    mockConfigService.get
      .mockReturnValueOnce('http://baseurl')
      .mockReturnValueOnce('user')
      .mockReturnValueOnce('pass');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ItracksafeService,
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<ItracksafeService>(ItracksafeService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('md5', () => {
    it('should hash the value', () => {
      const result = (service as any).md5('test');
      expect(result).toBeDefined();
      expect(typeof result).toBe('string');
    });
  });

  describe('login', () => {
    it('should login and set token', async () => {
      const mockResponse = {
        data: { status: 0, token: 'token123' },
      };
      mockHttpService.post.mockReturnValue(of(mockResponse));

      const result = await service.login('user', 'pass');

      expect(result).toEqual(mockResponse.data);
      expect((service as any).token).toBe('token123');
    });

    it('should throw error on login failure', async () => {
      const mockResponse = {
        data: { status: 1, cause: 'error' },
      };
      mockHttpService.post.mockReturnValue(of(mockResponse));

      await expect(service.login('user', 'pass')).rejects.toThrow('Login Failed: error');
    });
  });

  describe('request', () => {
    it('should make authenticated request', async () => {
      (service as any).token = 'token123';
      (service as any).tokenExpire = Date.now() + 100000;
      const mockResponse = { data: 'response' };
      mockHttpService.post.mockReturnValue(of(mockResponse));

      const result = await (service as any).request('action', { key: 'value' });

      expect(result).toBe('response');
      expect(mockHttpService.post).toHaveBeenCalledWith(
        'http://baseurl?action=action&token=token123',
        { key: 'value' },
      );
    });
  });

  describe('getDevices', () => {
    it('should return devices from groups', async () => {
      const mockData = {
        groups: [
          { devices: [{ id: 1 }, { id: 2 }] },
          { devices: [{ id: 3 }] },
        ],
      };
      jest.spyOn(service as any, 'request').mockResolvedValue(mockData);

      const result = await service.getDevices('user');

      expect(result).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
    });
  });

  describe('getTrackHistory', () => {
    it('should map records to TrackDTO', async () => {
      const mockData = {
        records: [
          {
            updatetime: '2023-01-01T00:00:00Z',
            speed: 50,
            totaldistance: 100,
            stralarmen: 'alarm',
            strstatusen: 'ACC ON',
            gotsrc: 'gps',
            callon: 10,
            callat: 20,
            course: 90,
            arrivedtime: '2023-01-01T00:00:00Z',
            status: 2,
          },
        ],
      };
      jest.spyOn(service as any, 'request').mockResolvedValue(mockData);
      jest.spyOn(DirectionHelper, 'getDirection').mockReturnValue('East');

      const result = await service.getTrackHistory('device', 'start', 'end');

      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        updateTime: '2023-01-01T00:00:00.000Z',
        speed: 50,
        totalMileage: 100,
        accStatus: 'ON',
        alarm: 'alarm',
        locType: 'gps',
        longitude: 10,
        latitude: 20,
        direction: 'East (90º)',
      });
    });
  });

  describe('extractAccStatus', () => {
    it('should extract from strstatusen', () => {
      const result = (service as any).extractAccStatus({ strstatusen: 'ACC ON' });
      expect(result).toBe('ON');
    });

    it('should extract from status bit', () => {
      const result = (service as any).extractAccStatus({ status: 2 });
      expect(result).toBe('ON');
    });
  });

  describe('getDirectionWithDegree', () => {
    it('should return unknown for 0', () => {
      const result = (service as any).getDirectionWithDegree(0);
      expect(result).toBe('Unknown (0°)');
    });

    it('should return direction for other degrees', () => {
      const result = (service as any).getDirectionWithDegree(90);
      expect(result).toBe('East (90º)');
    });
  });
});