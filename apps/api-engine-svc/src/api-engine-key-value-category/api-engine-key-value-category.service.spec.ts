import { Test, TestingModule } from '@nestjs/testing';
import { ApiEngineKeyValueCategoryService } from './api-engine-key-value-category.service';

describe('ApiEngineKeyValueCategoryService', () => {
  let service: ApiEngineKeyValueCategoryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ApiEngineKeyValueCategoryService],
    }).compile();

    service = module.get<ApiEngineKeyValueCategoryService>(ApiEngineKeyValueCategoryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
