import { Test, TestingModule } from '@nestjs/testing';
import { GeneralBankBranchController } from './general-bank-branch.controller';
import { GeneralBankBranchService } from './general-bank-branch.service';

describe('GeneralBankBranchController', () => {
  let controller: GeneralBankBranchController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GeneralBankBranchController],
      providers: [GeneralBankBranchService],
    }).compile();

    controller = module.get<GeneralBankBranchController>(GeneralBankBranchController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
