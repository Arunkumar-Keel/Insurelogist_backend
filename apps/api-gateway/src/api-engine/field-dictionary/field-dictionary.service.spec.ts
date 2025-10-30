import { Test, TestingModule } from '@nestjs/testing';
import { FieldDictionaryService } from './field-dictionary.service';

describe('FieldDictionaryService', () => {
  let service: FieldDictionaryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [FieldDictionaryService],
    }).compile();

    service = module.get<FieldDictionaryService>(FieldDictionaryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
