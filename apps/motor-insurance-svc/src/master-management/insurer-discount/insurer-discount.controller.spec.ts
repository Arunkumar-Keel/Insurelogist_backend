import { Test, TestingModule } from '@nestjs/testing';
import { InsurerDiscountController } from './insurer-discount.controller';
import { InsurerDiscountService } from './insurer-discount.service';

describe('InsurerDiscountController', () => {
  let controller: InsurerDiscountController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [InsurerDiscountController],
      providers: [InsurerDiscountService],
    }).compile();

    controller = module.get<InsurerDiscountController>(InsurerDiscountController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
