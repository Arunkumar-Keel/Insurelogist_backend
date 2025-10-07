import { Test, TestingModule } from '@nestjs/testing';
import { InsurerDistrictService } from './insurer-district.service';

describe('InsurerDistrictService', () => {
  let service: InsurerDistrictService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [InsurerDistrictService],
    }).compile();

    service = module.get<InsurerDistrictService>(InsurerDistrictService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
