import { Test, TestingModule } from '@nestjs/testing';
import { InsurerCountryService } from './insurer-country.service';

describe('InsurerCountryService', () => {
  let service: InsurerCountryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [InsurerCountryService],
    }).compile();

    service = module.get<InsurerCountryService>(InsurerCountryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
