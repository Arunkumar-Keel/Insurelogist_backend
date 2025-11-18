import { Test, TestingModule } from '@nestjs/testing';
import { WorkflowStepFieldMappingService } from './workflow-step-field-mapping.service';

describe('WorkflowStepFieldMappingService', () => {
  let service: WorkflowStepFieldMappingService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [WorkflowStepFieldMappingService],
    }).compile();

    service = module.get<WorkflowStepFieldMappingService>(WorkflowStepFieldMappingService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
