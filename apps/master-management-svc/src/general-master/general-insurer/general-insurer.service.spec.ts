import { Test, TestingModule } from '@nestjs/testing';
import { GeneralInsurerService } from './general-insurer.service';

describe('GeneralInsurerService', () => {
  let service: GeneralInsurerService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GeneralInsurerService],
    }).compile();

    service = module.get<GeneralInsurerService>(GeneralInsurerService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
