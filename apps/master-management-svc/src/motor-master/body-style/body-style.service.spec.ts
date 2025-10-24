import { Test, TestingModule } from '@nestjs/testing';
import { BodyStyleService } from './body-style.service';

describe('BodyStyleService', () => {
  let service: BodyStyleService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [BodyStyleService],
    }).compile();

    service = module.get<BodyStyleService>(BodyStyleService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
