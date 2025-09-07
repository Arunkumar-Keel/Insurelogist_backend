import { Test, TestingModule } from '@nestjs/testing';
import { MasterManagementController } from './master-management.controller';
import { MasterManagementService } from './master-management.service';

describe('MasterManagementController', () => {
  let masterManagementController: MasterManagementController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [MasterManagementController],
      providers: [MasterManagementService],
    }).compile();

    masterManagementController = app.get<MasterManagementController>(MasterManagementController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(masterManagementController.getHello()).toBe('Hello World!');
    });
  });
});
