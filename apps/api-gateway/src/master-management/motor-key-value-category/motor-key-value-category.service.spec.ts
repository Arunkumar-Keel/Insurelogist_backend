import { Test, TestingModule } from '@nestjs/testing';
import { MotorKeyValueCategoryService } from './motor-key-value-category.service';

describe('MotorKeyValueCategoryService', () => {
  let service: MotorKeyValueCategoryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MotorKeyValueCategoryService],
    }).compile();

    service = module.get<MotorKeyValueCategoryService>(MotorKeyValueCategoryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
