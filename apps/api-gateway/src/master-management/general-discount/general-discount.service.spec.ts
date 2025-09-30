import { Test, TestingModule } from '@nestjs/testing';
import { GeneralDiscountService } from './general-discount.service';

describe('GeneralDiscountService', () => {
  let service: GeneralDiscountService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GeneralDiscountService],
    }).compile();

    service = module.get<GeneralDiscountService>(GeneralDiscountService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
