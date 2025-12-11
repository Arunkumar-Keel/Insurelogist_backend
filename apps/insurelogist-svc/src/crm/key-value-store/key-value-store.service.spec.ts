import { Test, TestingModule } from '@nestjs/testing';
import { KeyValueStoreService } from './key-value-store.service';

describe('KeyValueStoreService', () => {
  let service: KeyValueStoreService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [KeyValueStoreService],
    }).compile();

    service = module.get<KeyValueStoreService>(KeyValueStoreService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
