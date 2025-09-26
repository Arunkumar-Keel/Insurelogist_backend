import { Test, TestingModule } from '@nestjs/testing';
import { GeneralFinancerListMasterController } from './general-financer-list-master.controller';
import { GeneralFinancerListMasterService } from './general-financer-list-master.service';

describe('GeneralFinancerListMasterController', () => {
  let controller: GeneralFinancerListMasterController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GeneralFinancerListMasterController],
      providers: [GeneralFinancerListMasterService],
    }).compile();

    controller = module.get<GeneralFinancerListMasterController>(GeneralFinancerListMasterController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
