
import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateWorkflowDto } from "./dto/workFlowOrchestrator.dto";

interface OrchestratorServiceGrpc {
  CreateOrchestratorData(data: CreateWorkflowDto): Observable<any>;
}

@Injectable()
export class OrchestratorService {
 private grpcService: OrchestratorServiceGrpc;
   constructor(@Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc) { }
   onModuleInit() {
     this.grpcService = this.client.getService<OrchestratorServiceGrpc>('OrchestrationService');
   }
 
 
   async createWorkFlowOrchestration(
    dto: CreateWorkflowDto,
  ): Promise<any> {
    return await firstValueFrom(this.grpcService.CreateOrchestratorData(dto));
  }
 
}
