import { Test, TestingModule } from '@nestjs/testing';
import { SchemaDependencyService } from './schema-dependency.service';

describe('SchemaDependencyService', () => {
  let service: SchemaDependencyService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SchemaDependencyService],
    }).compile();

    service = module.get<SchemaDependencyService>(SchemaDependencyService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
