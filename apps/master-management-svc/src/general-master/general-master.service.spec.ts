import { Test, TestingModule } from '@nestjs/testing';
import { GeneralMasterService } from './general-master.service';

describe('GeneralMasterService', () => {
  let service: GeneralMasterService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GeneralMasterService],
    }).compile();

    service = module.get<GeneralMasterService>(GeneralMasterService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
