import { Test, TestingModule } from '@nestjs/testing';
import { InsurerDiscountService } from './insurer-discount.service';

describe('InsurerDiscountService', () => {
  let service: InsurerDiscountService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [InsurerDiscountService],
    }).compile();

    service = module.get<InsurerDiscountService>(InsurerDiscountService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
