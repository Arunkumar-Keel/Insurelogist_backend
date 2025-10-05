import { Test, TestingModule } from '@nestjs/testing';
import { InsurerCityService } from './insurer-city.service';

describe('InsurerCityService', () => {
  let service: InsurerCityService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [InsurerCityService],
    }).compile();

    service = module.get<InsurerCityService>(InsurerCityService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
