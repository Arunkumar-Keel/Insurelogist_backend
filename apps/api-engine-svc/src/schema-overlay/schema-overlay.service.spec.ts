import { Test, TestingModule } from '@nestjs/testing';
import { SchemaOverlayService } from './schema-overlay.service';

describe('SchemaOverlayService', () => {
  let service: SchemaOverlayService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SchemaOverlayService],
    }).compile();

    service = module.get<SchemaOverlayService>(SchemaOverlayService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
