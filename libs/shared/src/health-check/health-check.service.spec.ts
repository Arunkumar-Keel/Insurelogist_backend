import { Test, TestingModule } from '@nestjs/testing';
import { GrpcHealthService } from "./health-check.service";

describe('HealthCheckService', () => {
  let service: GrpcHealthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [GrpcHealthService],
    }).compile();

    service = module.get<GrpcHealthService>(GrpcHealthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
