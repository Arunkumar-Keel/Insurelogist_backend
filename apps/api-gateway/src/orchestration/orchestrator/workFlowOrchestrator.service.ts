import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateWorkflowDto } from './dto/Orchestrator.dto';

interface ExecuteWorkflowRequest {
  workflowCode: string;
  insurerRegistryId?: string;
  entityTypeId?: string;
  entityId?: string;
  inputData: string; // JSON stringified
  metadata?: string; // JSON stringified
}

interface OrchestratorServiceGrpc {
  WorkFlowOrchestrator(data: ExecuteWorkflowRequest): Observable<any>;
}

@Injectable()
export class OrchestratorService {
  private grpcService: OrchestratorServiceGrpc;

  constructor(@Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<OrchestratorServiceGrpc>('OrchestrationService');
  }

  async createWorkFlowOrchestration(dto: CreateWorkflowDto): Promise<any> {
    // Transform DTO to gRPC request format
    const grpcRequest: ExecuteWorkflowRequest = {
      workflowCode: dto.workflowCode,
      insurerRegistryId: dto.insurerRegistryId,
      entityTypeId: dto.entityTypeId,
      entityId: dto.entityId,
      inputData: JSON.stringify(dto.inputData),
      metadata: dto.metadata ? JSON.stringify(dto.metadata) : undefined
    };

    return await firstValueFrom(this.grpcService.WorkFlowOrchestrator(grpcRequest));
  }
}
