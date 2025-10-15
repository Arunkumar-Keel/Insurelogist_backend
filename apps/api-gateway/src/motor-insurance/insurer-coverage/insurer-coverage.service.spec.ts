import { Test, TestingModule } from '@nestjs/testing';
import { InsurerCoverageService } from './insurer-coverage.service';

describe('InsurerCoverageService', () => {
  let service: InsurerCoverageService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [InsurerCoverageService],
    }).compile();

    service = module.get<InsurerCoverageService>(InsurerCoverageService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
