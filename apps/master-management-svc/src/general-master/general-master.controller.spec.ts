import { Test, TestingModule } from '@nestjs/testing';
import { GeneralMasterController } from './general-master.controller';

describe('GeneralMasterController', () => {
  let controller: GeneralMasterController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GeneralMasterController],
    }).compile();

    controller = module.get<GeneralMasterController>(GeneralMasterController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
