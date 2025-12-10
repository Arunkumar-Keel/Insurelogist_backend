import { Test, TestingModule } from '@nestjs/testing';
import { InsurelogistSvcController } from './insurelogist-svc.controller';
import { InsurelogistSvcService } from './insurelogist-svc.service';

describe('InsurelogistSvcController', () => {
  let insurelogistSvcController: InsurelogistSvcController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [InsurelogistSvcController],
      providers: [InsurelogistSvcService],
    }).compile();

    insurelogistSvcController = app.get<InsurelogistSvcController>(InsurelogistSvcController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(insurelogistSvcController.getHello()).toBe('Hello World!');
    });
  });
});
