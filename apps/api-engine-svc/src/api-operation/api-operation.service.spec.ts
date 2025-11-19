import { Test, TestingModule } from '@nestjs/testing';
import { ApiOperationService } from './api-operation.service';

describe('ApiOperationService', () => {
  let service: ApiOperationService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ApiOperationService],
    }).compile();

    service = module.get<ApiOperationService>(ApiOperationService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
