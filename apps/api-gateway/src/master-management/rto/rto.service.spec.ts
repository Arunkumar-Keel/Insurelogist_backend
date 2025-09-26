import { Test, TestingModule } from '@nestjs/testing';
import { RtoService } from './rto.service';

describe('RtoService', () => {
  let service: RtoService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RtoService],
    }).compile();

    service = module.get<RtoService>(RtoService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
