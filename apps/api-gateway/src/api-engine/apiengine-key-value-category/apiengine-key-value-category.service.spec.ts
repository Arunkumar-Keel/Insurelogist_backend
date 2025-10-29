import { Test, TestingModule } from '@nestjs/testing';
import { ApiengineKeyValueCategoryService } from './apiengine-key-value-category.service';

describe('ApiengineKeyValueCategoryService', () => {
  let service: ApiengineKeyValueCategoryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ApiengineKeyValueCategoryService],
    }).compile();

    service = module.get<ApiengineKeyValueCategoryService>(ApiengineKeyValueCategoryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
