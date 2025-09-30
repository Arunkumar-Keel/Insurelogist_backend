import { Test, TestingModule } from '@nestjs/testing';
import { RtoController } from './rto.controller';
import { RtoService } from './rto.service';

describe('RtoController', () => {
  let controller: RtoController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RtoController],
      providers: [RtoService],
    }).compile();

    controller = module.get<RtoController>(RtoController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
