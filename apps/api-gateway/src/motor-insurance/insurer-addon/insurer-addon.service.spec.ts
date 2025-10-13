import { Test, TestingModule } from '@nestjs/testing';
import { InsurerAddonService } from './insurer-addon.service';

describe('InsurerAddonService', () => {
  let service: InsurerAddonService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [InsurerAddonService],
    }).compile();

    service = module.get<InsurerAddonService>(InsurerAddonService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
