import { Test, TestingModule } from '@nestjs/testing';
import { InsurerCoverageController } from './insurer-coverage.controller';
import { InsurerCoverageService } from './insurer-coverage.service';

describe('InsurerCoverageController', () => {
  let controller: InsurerCoverageController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [InsurerCoverageController],
      providers: [InsurerCoverageService],
    }).compile();

    controller = module.get<InsurerCoverageController>(InsurerCoverageController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
