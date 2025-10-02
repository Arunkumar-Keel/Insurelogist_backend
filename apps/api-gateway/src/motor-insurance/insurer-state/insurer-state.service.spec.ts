import { Test, TestingModule } from '@nestjs/testing';
import { InsurerStateService } from './insurer-state.service';

describe('InsurerStateService', () => {
  let service: InsurerStateService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [InsurerStateService],
    }).compile();

    service = module.get<InsurerStateService>(InsurerStateService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
