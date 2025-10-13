import { Test, TestingModule } from '@nestjs/testing';
import { InsurerAddonsService } from './insurer-addons.service';

describe('InsurerAddonsService', () => {
  let service: InsurerAddonsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [InsurerAddonsService],
    }).compile();

    service = module.get<InsurerAddonsService>(InsurerAddonsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
