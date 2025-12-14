import { Test, TestingModule } from '@nestjs/testing';
import { KeyValueCategoryService } from './key-value-category.service';

describe('KeyValueCategoryService', () => {
  let service: KeyValueCategoryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [KeyValueCategoryService],
    }).compile();

    service = module.get<KeyValueCategoryService>(KeyValueCategoryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
