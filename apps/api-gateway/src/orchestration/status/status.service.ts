import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { PauseWorkflowRequest, WorkflowCompleteGrpcPayload } from './interface/status.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { WorkflowCancel, WorkflowCompleteDto, WorkflowPauseDto, WorkflowResumeDto } from './dto/workflow-pause.dto';


interface IOrchestrationServiceGrpc {
  getStatus(data: { id: string, meta?: Record<string, any> }): Observable<any>;
  getCurrentStep(data: { id: string, meta?: Record<string, any> }): Observable<any>;
  workflowPause(data: PauseWorkflowRequest): Observable<any>;
  workflowResume(data: any): Observable<any>;
  workflowCancel(data: WorkflowCancel): Observable<any>;
  workflowComplete(data: WorkflowCompleteGrpcPayload): Observable<any>;




}
@Injectable()
export class StatusService {
  private grpcService: IOrchestrationServiceGrpc;

  constructor(@Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IOrchestrationServiceGrpc>('OrchestrationService');
  }

  async getStatus(id: string, meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getStatus({ id, meta }));
  }

  async getCurrentStep(id: string, meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getCurrentStep({ id, meta }));
  }

  async workflowPause(id: string, dto: WorkflowPauseDto, meta?: Record<string, any>,
  ) {
    const payload = {
      id,
      ...dto,
      meta,
    };
    return await firstValueFrom(this.grpcService.workflowPause(payload),
    );
  }

  async workflowResume(id: string, dto: WorkflowResumeDto, meta?: Record<string, any>,
  ) {
    const payload = {
      id,
      ...dto,
      meta,
    };
    return await firstValueFrom(this.grpcService.workflowResume(payload),
    );
  }

   async workflowCancel(id: string, dto: WorkflowCancel, meta?: Record<string, any>,
  ) {
    const payload = {
      id,
      ...dto,
      meta,
    };
    return await firstValueFrom(this.grpcService.workflowCancel(payload),
    );
  }
   async workflowComplete(id: string, dto: WorkflowCompleteDto, meta?: Record<string, any>,
  ) {
    const payload = {
      id,
      ...dto,
     workflowInput: JSON.stringify(dto.workflowInput),
      meta,
    };
    return await firstValueFrom(this.grpcService.workflowComplete(payload),
    );
  }

}
