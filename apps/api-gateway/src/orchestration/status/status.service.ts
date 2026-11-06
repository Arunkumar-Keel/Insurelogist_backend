import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { GetWorkflowStepResultRequest, GetWorkflowStepResultResponse, ParsedWorkflowStepResult, PauseWorkflowRequest, WorkflowCompleteGrpcPayload } from './interface/status.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { WorkflowCancel, WorkflowCompleteDto, WorkflowPauseDto, WorkflowResumeDto } from './dto/workflow-pause.dto';


interface IOrchestrationServiceGrpc {
  getStatus(data: { id: string, meta?: Record<string, any> }): Observable<any>;
  getCurrentStep(data: { id: string, meta?: Record<string, any> }): Observable<any>;
  workflowPause(data: PauseWorkflowRequest): Observable<any>;
  workflowResume(data: any): Observable<any>;
  workflowCancel(data: WorkflowCancel): Observable<any>;
  workflowComplete(data: WorkflowCompleteGrpcPayload): Observable<any>;
   getWorkflowResult(data: {
    workflowInstanceId: string;
    includeStepDetails?: boolean;
    includeContextData?: boolean;
    meta?: string;
  }): Observable<any>;
    getWorkflowStepResult(data: GetWorkflowStepResultRequest): Observable<GetWorkflowStepResultResponse>;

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
      ZEOptedInPreviousPolicy:
        dto.ZEOptedInPreviousPolicy !== undefined
          ? String(dto.ZEOptedInPreviousPolicy)
          : undefined,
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
      workFlowInPut: dto.workFlowInPut ? JSON.stringify(dto.workFlowInPut) : undefined,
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


   async getWorkflowResult(
    workflowInstanceId: string,
    includeStepDetails?: boolean,
    includeContextData?: boolean,
    meta?: Record<string, any>,
  ) {
    const payload: any = {
      workflowInstanceId,
      includeStepDetails,
      includeContextData,
      meta: meta ? JSON.stringify(meta) : undefined,
    };

    const response : any = await firstValueFrom(
      this.grpcService.getWorkflowResult(payload),
    );
    // return {
    //   workflowInstanceId: response.workflowInstanceId,
    //   workflowStatus: response.workflowStatus,
    //   resultData: response.resultData ? JSON.parse(response.resultData) : undefined,
    //   stepResults: response.stepResults ? JSON.parse(response.stepResults) : undefined,
    //   error: response.error ? JSON.parse(response.error) : undefined,
    //   metadata: JSON.parse(response.metadata),
    // };
console.log(response,"jnnjnjnjnj")

   return {
  workflowInstanceId: response.workflowInstanceId,
  workflowStatus: response.workflowStatus,

  resultData: response.resultDataJson
      ? JSON.parse(response.resultDataJson)   
      : {},

  stepResults: response.stepResultsJson
    ? JSON.parse(response.stepResultsJson)
    : [],
completeResults: response.completedStepOutputsJson 
    ? JSON.parse(response.completedStepOutputsJson )
    : [],
  error: response.errorJson
    ? JSON.parse(response.errorJson)
    : null,
  metadata: response.metadataJson
    ? JSON.parse(response.metadataJson)
    : {},
    entityId: response.entityId ?? null,
    
};
  }


async getWorkflowStepResult(
  workflowInstanceId: string,
  stepCode: string,
  meta?: Record<string, any>,
): Promise<ParsedWorkflowStepResult> {
  const payload: GetWorkflowStepResultRequest = {
    workflowInstanceId,
    stepCode,
    meta: meta ? JSON.stringify(meta) : undefined,
  };

  try {
    const response: GetWorkflowStepResultResponse = await firstValueFrom(
      this.grpcService.getWorkflowStepResult(payload),
    );

    // Parse JSON strings back to objects
    return {
      workflowInstanceId: response.workflowInstanceId,
      workflowStatus: response.workflowStatus,
      step: response.step ? JSON.parse(response.step) : undefined,
      execution: response.execution ? JSON.parse(response.execution) : undefined,
      data: response.data ? JSON.parse(response.data) : undefined,
      error: response.error ? JSON.parse(response.error) : undefined,
      metadata: response.metadata ? JSON.parse(response.metadata) : undefined,
    };
  } catch (error) {
    // gRPC errors will be caught here and re-thrown
    console.error('gRPC error in getWorkflowStepResult:', error);
    throw error;
  }
}
}
