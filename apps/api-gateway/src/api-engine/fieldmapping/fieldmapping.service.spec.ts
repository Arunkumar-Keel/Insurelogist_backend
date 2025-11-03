import { Test, TestingModule } from '@nestjs/testing';
import { FieldmappingService } from './fieldmapping.service';

describe('FieldmappingService', () => {
  let service: FieldmappingService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [FieldmappingService],
    }).compile();

    service = module.get<FieldmappingService>(FieldmappingService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
