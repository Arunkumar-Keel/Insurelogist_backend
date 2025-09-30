import { Test, TestingModule } from '@nestjs/testing';
import { GeneralKeyValueCategoryService } from './general-key-value-category.service';

describe('GeneralKeyValueCategoryService', () => {
  let service: GeneralKeyValueCategoryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GeneralKeyValueCategoryService],
    }).compile();

    service = module.get<GeneralKeyValueCategoryService>(GeneralKeyValueCategoryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
