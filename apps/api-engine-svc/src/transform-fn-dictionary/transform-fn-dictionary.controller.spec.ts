import { Test, TestingModule } from '@nestjs/testing';
import { TransformFnDictionaryController } from './transform-fn-dictionary.controller';
import { TransformFnDictionaryService } from './transform-fn-dictionary.service';

describe('TransformFnDictionaryController', () => {
  let controller: TransformFnDictionaryController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TransformFnDictionaryController],
      providers: [TransformFnDictionaryService],
    }).compile();

    controller = module.get<TransformFnDictionaryController>(TransformFnDictionaryController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
