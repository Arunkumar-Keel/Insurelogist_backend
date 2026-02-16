export interface IExecuteStepRequest {
  readonly workflowInstanceId: string;
  readonly stepId: string;
  readonly stepInstanceId: string;
  readonly stepCode: string;
  readonly stepType: string;
  readonly inputJson: string;
  readonly executionContextJson: string;
  readonly configJson: string;
  readonly isOptional: boolean;
  readonly retryCount: number;
}

export interface IExecuteStepResponse {
  readonly success: boolean;
  readonly outputDataJson?: string;
  readonly error?: IErrorDetails;
  readonly metadata?: IExecutionMetadata;
}

export interface IErrorDetails {
  readonly code: string;
  readonly message: string;
  readonly userMessage?: string;
  readonly retryable?: boolean;
  readonly detailsJson?: string;
}

export interface IExecutionMetadata {
  readonly durationMs: number;
  readonly retryCount: number;
  readonly statusCode?: number;
  readonly timestamp: string;
}

export interface IGetStepStatusRequest {
  readonly stepInstanceId: string;
}

export interface IGetStepStatusResponse {
  readonly status: string;
  readonly outputDataJson?: string;
  readonly errorMessage?: string;
  readonly startedAt?: string;
  readonly completedAt?: string;
}

export interface IGetWorkflowStatusRequest {
  readonly workflowInstanceId: string;
}

export interface IGetWorkflowStatusResponse {
  readonly status: string;
  readonly startedAt?: string;
  readonly completedAt?: string;
  readonly totalSteps: number;
  readonly completedSteps: number;
  readonly failedSteps: number;
  readonly contextDataJson?: string;
}