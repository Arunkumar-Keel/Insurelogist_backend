import { Test, TestingModule } from '@nestjs/testing';
import { AuditSvcController } from './audit-svc.controller';
import { AuditSvcService } from './audit-svc.service';

describe('AuditSvcController', () => {
  let auditSvcController: AuditSvcController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AuditSvcController],
      providers: [AuditSvcService],
    }).compile();

    auditSvcController = app.get<AuditSvcController>(AuditSvcController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(auditSvcController.getHello()).toBe('Hello World!');
    });
  });
});
