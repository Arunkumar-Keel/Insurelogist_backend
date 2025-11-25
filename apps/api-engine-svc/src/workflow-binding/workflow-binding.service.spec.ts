import { Test, TestingModule } from '@nestjs/testing';
import { WorkflowBindingService } from './workflow-binding.service';

describe('WorkflowBindingService', () => {
  let service: WorkflowBindingService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [WorkflowBindingService],
    }).compile();

    service = module.get<WorkflowBindingService>(WorkflowBindingService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
