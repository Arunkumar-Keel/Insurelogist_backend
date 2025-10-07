import { Test, TestingModule } from '@nestjs/testing';
import { GeneralCoverageService } from './general-coverage.service';

describe('GeneralCoverageService', () => {
  let service: GeneralCoverageService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GeneralCoverageService],
    }).compile();

    service = module.get<GeneralCoverageService>(GeneralCoverageService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
