import { Test, TestingModule } from '@nestjs/testing';
import { TransformFnDictionaryService } from './transform-fn-dictionary.service';

describe('TransformFnDictionaryService', () => {
  let service: TransformFnDictionaryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TransformFnDictionaryService],
    }).compile();

    service = module.get<TransformFnDictionaryService>(TransformFnDictionaryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
