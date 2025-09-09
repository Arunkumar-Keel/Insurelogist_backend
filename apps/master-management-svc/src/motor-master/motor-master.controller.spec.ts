import { Test, TestingModule } from '@nestjs/testing';
import { MotorMasterController } from './motor-master.controller';

describe('MotorMasterController', () => {
  let controller: MotorMasterController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MotorMasterController],
    }).compile();

    controller = module.get<MotorMasterController>(MotorMasterController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
