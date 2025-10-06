import { Test, TestingModule } from '@nestjs/testing';
import { ApiEngineSvcController } from './api-engine-svc.controller';
import { ApiEngineSvcService } from './api-engine-svc.service';

describe('ApiEngineSvcController', () => {
  let apiEngineSvcController: ApiEngineSvcController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [ApiEngineSvcController],
      providers: [ApiEngineSvcService],
    }).compile();

    apiEngineSvcController = app.get<ApiEngineSvcController>(ApiEngineSvcController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(apiEngineSvcController.getHello()).toBe('Hello World!');
    });
  });
});
