import { Test, TestingModule } from '@nestjs/testing';
import { GeneralKeyValueStoreService } from './general-key-value-store.service';

describe('GeneralKeyValueStoreService', () => {
  let service: GeneralKeyValueStoreService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GeneralKeyValueStoreService],
    }).compile();

    service = module.get<GeneralKeyValueStoreService>(GeneralKeyValueStoreService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
