import { Test, TestingModule } from '@nestjs/testing';
import { GeneralFinancerListMasterService } from './general-financer-list-master.service';

describe('GeneralFinancerListMasterService', () => {
  let service: GeneralFinancerListMasterService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GeneralFinancerListMasterService],
    }).compile();

    service = module.get<GeneralFinancerListMasterService>(GeneralFinancerListMasterService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
