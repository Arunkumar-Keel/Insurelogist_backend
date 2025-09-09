import { Test, TestingModule } from '@nestjs/testing';
import { MotorMasterService } from './motor-master.service';

describe('MotorMasterService', () => {
  let service: MotorMasterService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MotorMasterService],
    }).compile();

    service = module.get<MotorMasterService>(MotorMasterService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
