import { Test, TestingModule } from '@nestjs/testing';
import { MotorKeyValueStoreService } from './motor-key-value-store.service';

describe('MotorKeyValueStoreService', () => {
  let service: MotorKeyValueStoreService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MotorKeyValueStoreService],
    }).compile();

    service = module.get<MotorKeyValueStoreService>(MotorKeyValueStoreService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
