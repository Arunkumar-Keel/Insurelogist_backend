import { Test, TestingModule } from '@nestjs/testing';
import { GeneralBankService } from './general-bank.service';

describe('GeneralBankService', () => {
  let service: GeneralBankService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GeneralBankService],
    }).compile();

    service = module.get<GeneralBankService>(GeneralBankService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
