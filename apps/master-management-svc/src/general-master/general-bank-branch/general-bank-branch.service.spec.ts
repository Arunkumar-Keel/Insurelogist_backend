import { Test, TestingModule } from '@nestjs/testing';
import { GeneralBankBranchService } from './general-bank-branch.service';

describe('GeneralBankBranchService', () => {
  let service: GeneralBankBranchService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GeneralBankBranchService],
    }).compile();

    service = module.get<GeneralBankBranchService>(GeneralBankBranchService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
