import { Test, TestingModule } from '@nestjs/testing';
import { ApiEngineKeyValueStoreService } from './api-engine-key-value-store.service';

describe('ApiEngineKeyValueStoreService', () => {
  let service: ApiEngineKeyValueStoreService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ApiEngineKeyValueStoreService],
    }).compile();

    service = module.get<ApiEngineKeyValueStoreService>(ApiEngineKeyValueStoreService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
