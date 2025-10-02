import { Test, TestingModule } from '@nestjs/testing';
import { MmvController } from './mmv.controller';

describe('MmvController', () => {
  let controller: MmvController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MmvController],
    }).compile();

    controller = module.get<MmvController>(MmvController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
