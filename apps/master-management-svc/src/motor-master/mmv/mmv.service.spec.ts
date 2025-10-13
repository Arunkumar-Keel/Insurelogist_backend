import { Test, TestingModule } from '@nestjs/testing';
import { MmvService } from './mmv.service';

describe('MmvService', () => {
  let service: MmvService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MmvService],
    }).compile();

    service = module.get<MmvService>(MmvService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
