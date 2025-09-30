import { Test, TestingModule } from '@nestjs/testing';
import { GeneralDiscountController } from './general-discount.controller';
import { GeneralDiscountService } from './general-discount.service';

describe('GeneralDiscountController', () => {
  let controller: GeneralDiscountController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GeneralDiscountController],
      providers: [GeneralDiscountService],
    }).compile();

    controller = module.get<GeneralDiscountController>(GeneralDiscountController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
