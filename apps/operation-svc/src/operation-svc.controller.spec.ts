import { Test, TestingModule } from '@nestjs/testing';
import { OperationSvcController } from './operation-svc.controller';
import { OperationSvcService } from './operation-svc.service';

describe('OperationSvcController', () => {
  let operationSvcController: OperationSvcController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [OperationSvcController],
      providers: [OperationSvcService],
    }).compile();

    operationSvcController = app.get<OperationSvcController>(OperationSvcController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(operationSvcController.getHello()).toBe('Hello World!');
    });
  });
});
