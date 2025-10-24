import { Test, TestingModule } from '@nestjs/testing';
import { BodyTypeService } from './body-type.service';

describe('BodyTypeService', () => {
  let service: BodyTypeService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [BodyTypeService],
    }).compile();

    service = module.get<BodyTypeService>(BodyTypeService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
