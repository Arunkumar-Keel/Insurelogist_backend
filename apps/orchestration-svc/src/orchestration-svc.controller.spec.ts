import { Test, TestingModule } from '@nestjs/testing';
import { OrchestrationSvcController } from './orchestration-svc.controller';
import { OrchestrationSvcService } from './orchestration-svc.service';

describe('OrchestrationSvcController', () => {
  let orchestrationSvcController: OrchestrationSvcController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [OrchestrationSvcController],
      providers: [OrchestrationSvcService],
    }).compile();

    orchestrationSvcController = app.get<OrchestrationSvcController>(OrchestrationSvcController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(orchestrationSvcController.getHello()).toBe('Hello World!');
    });
  });
});
