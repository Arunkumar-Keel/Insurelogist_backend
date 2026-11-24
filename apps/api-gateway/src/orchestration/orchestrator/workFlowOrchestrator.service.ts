import { Inject, Injectable } from "@nestjs/common";
import { firstValueFrom, Observable } from "rxjs";
import type { ClientGrpc } from "@nestjs/microservices";
import { CreateWorkflowDto, GetGhiDomainDto } from "./dto/Orchestrator.dto";

interface ExecuteWorkflowRequest {
  workflowCode: string;
  insurerId?: string;
  entityTypeId?: string;
  entityId?: string;
  instanceKey?: string;
  workFlowInPut: string; // JSON stringified
  metadata?: string; // JSON stringified
}

interface GetWorkflowCompletionRequest {
  workflowInstanceId: string;
}

interface GetWorkflowSummaryRequest {
  workflowInstanceId: string;
}

interface IsWorkflowCompleteRequest {
  workflowInstanceId: string;
}

interface GetGhiDomainRequest {
  productCode: string;
  domainName: string;
}

interface OrchestratorServiceGrpc {
  WorkFlowOrchestrator(data: ExecuteWorkflowRequest): Observable<any>;
  GetWorkflowCompletion(data: GetWorkflowCompletionRequest): Observable<any>;
  GetWorkflowSummary(data: GetWorkflowSummaryRequest): Observable<any>;
  IsWorkflowComplete(data: IsWorkflowCompleteRequest): Observable<any>;
  HandleWebhookAuthentication(data: any): Observable<any>;
  HandleWebhookCallback(data: any): Observable<any>;
  GetGhiDomain(data: GetGhiDomainRequest): Observable<any>;
  ListJourneyWorkflows(data: any): Observable<any>;
}

@Injectable()
export class OrchestratorService {
  private grpcService: OrchestratorServiceGrpc;

  constructor(
    @Inject("ORCHESTRATION_SVC") private readonly client: ClientGrpc,
  ) {}

  onModuleInit() {
    this.grpcService = this.client.getService<OrchestratorServiceGrpc>(
      "OrchestrationService",
    );
  }

  async createWorkFlowOrchestration(dto: CreateWorkflowDto): Promise<any> {
    // Transform DTO to gRPC request format
    const grpcRequest: ExecuteWorkflowRequest = {
      workflowCode: dto.workflowCode,
      insurerId: dto.insurerId,
      entityTypeId: dto.entityTypeId,
      entityId: dto.entityId,
      instanceKey: dto.instanceKey,
      workFlowInPut: JSON.stringify(dto.workFlowInPut),
      metadata: dto.metadata ? JSON.stringify(dto.metadata) : undefined,
    };

    return await firstValueFrom(
      this.grpcService.WorkFlowOrchestrator(grpcRequest),
    );
  }

  /**
   * Get workflow completion status
   */
  async getWorkflowCompletion(workflowInstanceId: string): Promise<any> {
    const grpcRequest: GetWorkflowCompletionRequest = {
      workflowInstanceId,
    };

    const response = await firstValueFrom(
      this.grpcService.GetWorkflowCompletion(grpcRequest),
    );

    // Parse step details from response
    return {
      workflowInstanceId: response.workflowInstanceId,
      entityId: (response as any).entityId || null,
      status: response.status,
      isComplete: response.isComplete,
      progress: {
        total: response.progress.total,
        completed: response.progress.completed,
        failed: response.progress.failed,
        pending: response.progress.pending,
        running: response.progress.running,
        percentage: response.progress.percentage,
      },
      timing: {
        startedAt: response.timing.startedAt,
        completedAt: response.timing.completedAt,
        duration: response.timing.duration,
        estimatedCompletion: response.timing.estimatedCompletion,
      },
      steps: response.steps.map((step: any) => ({
        stepCode: step.stepCode,
        stepName: step.stepName,
        stepOrder: step.stepOrder,
        stepStatus: step.stepStatus,
        startedAt: step.startedAt,
        completedAt: step.completedAt,
        duration: step.duration,
        hasError: step.hasError,
        errorMessage: step.errorMessage,
        outputData: step.outputData ? JSON.parse(step.outputData) : null,
      })),
      nextAction: response.nextAction
        ? {
            type: response.nextAction.type,
            message: response.nextAction.message,
            pollAfterMs: response.nextAction.pollAfterMs,
          }
        : null,
    };
  }

  /**
   * Get workflow summary
   */
  async getWorkflowSummary(workflowInstanceId: string): Promise<any> {
    const grpcRequest: GetWorkflowSummaryRequest = {
      workflowInstanceId,
    };

    const response = await firstValueFrom(
      this.grpcService.GetWorkflowSummary(grpcRequest),
    );

    return {
      workflowInstanceId: response.workflowInstanceId,
      entityId: (response as any).entityId || null,
      status: response.status,
      isComplete: response.isComplete,
      completionPercentage: response.completionPercentage,
      totalSteps: response.totalSteps,
      completedSteps: response.completedSteps,
      failedSteps: response.failedSteps,
      pendingSteps: response.pendingSteps,
      runningSteps: response.runningSteps,
    };
  }

  /**
   * Check if workflow is complete
   */
  async isWorkflowComplete(workflowInstanceId: string): Promise<any> {
    const grpcRequest: IsWorkflowCompleteRequest = {
      workflowInstanceId,
    };

    const response = await firstValueFrom(
      this.grpcService.IsWorkflowComplete(grpcRequest),
    );

    return {
      workflowInstanceId: response.workflowInstanceId,
      isComplete: response.isComplete,
      status: response.status,
      progress: {
        completedSteps: response.progress.completed,
        totalSteps: response.progress.total,
        failedSteps: response.progress.failed,
        pendingSteps: response.progress.pending,
        percentage: response.progress.percentage,
      },
    };
  }

  /**
   * Get GHI Domain details via gRPC from orchestration service
   */
  async getGhiDomain(dto: GetGhiDomainDto): Promise<any> {
    const grpcRequest: GetGhiDomainRequest = {
      productCode: dto.productCode,
      domainName: dto.domainName,
    };

    const response = await firstValueFrom(
      this.grpcService.GetGhiDomain(grpcRequest),
    );

    if (response.success && response.data) {
      try {
        response.data = JSON.parse(response.data);
      } catch (error) {
        // Keep raw string if it's not valid JSON
      }
    }
    return response;
  }

  /**
   * List journey workflows grouped by entityId and userId
   */
  async listJourneyWorkflows(query: any): Promise<any> {
    return firstValueFrom(this.grpcService.ListJourneyWorkflows(query));
  }
}
