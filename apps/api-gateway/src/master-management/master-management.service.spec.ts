import { Test, TestingModule } from '@nestjs/testing';
import { MasterManagementService } from './master-management.service';

describe('MasterManagementService', () => {
  let service: MasterManagementService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MasterManagementService],
    }).compile();

    service = module.get<MasterManagementService>(MasterManagementService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
