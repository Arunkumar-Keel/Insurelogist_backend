import { Test, TestingModule } from '@nestjs/testing';
import { SchemaBindingService } from './schema-binding.service';

describe('SchemaBindingService', () => {
  let service: SchemaBindingService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SchemaBindingService],
    }).compile();

    service = module.get<SchemaBindingService>(SchemaBindingService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
