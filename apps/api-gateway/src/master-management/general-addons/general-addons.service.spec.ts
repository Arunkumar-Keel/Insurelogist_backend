import { Test, TestingModule } from '@nestjs/testing';
import { GeneralAddonsService } from './general-addons.service';

describe('GeneralAddonsService', () => {
  let service: GeneralAddonsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GeneralAddonsService],
    }).compile();

    service = module.get<GeneralAddonsService>(GeneralAddonsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
