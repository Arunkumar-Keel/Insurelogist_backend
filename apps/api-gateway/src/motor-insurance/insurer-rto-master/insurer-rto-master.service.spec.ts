import { Test, TestingModule } from '@nestjs/testing';
import { InsurerRtoMasterService } from './insurer-rto-master.service';

describe('InsurerRtoMasterService', () => {
  let service: InsurerRtoMasterService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [InsurerRtoMasterService],
    }).compile();

    service = module.get<InsurerRtoMasterService>(InsurerRtoMasterService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
