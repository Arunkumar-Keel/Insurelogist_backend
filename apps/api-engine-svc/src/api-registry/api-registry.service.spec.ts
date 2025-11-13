import { Test, TestingModule } from '@nestjs/testing';
import { ApiRegistryService } from './api-registry.service';

describe('ApiRegistryService', () => {
  let service: ApiRegistryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ApiRegistryService],
    }).compile();

    service = module.get<ApiRegistryService>(ApiRegistryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
