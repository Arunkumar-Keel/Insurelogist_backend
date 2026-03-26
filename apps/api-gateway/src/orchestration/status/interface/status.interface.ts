export interface Status{
     workflowInstanceId:string;
     workflowCode:string;
     currentStepCode:string;
     currentStepStatus:string;
     currentStepOrder:number;
     totalSteps:number;
     completionPercentage:string;
     elapsedTime:string;
     estimatedTime:string;
     steps:string;
     nextAction:string;
     errors:string;
}


export interface PauseWorkflowRequest {
  id: string;
  pausedReason?: string;
  meta?: Record<string, any>;
}

export interface WorkflowCompleteGrpcPayload {
  id: string;
  workflowInput: string; 
  completionReason?: string;
  meta?: Record<string, any>;
}


export interface WorkflowResultData {
  businessData: Record<string, any>;
  entityType?: string;
  entityId?: string;
}

export interface WorkflowStepResult {
  stepId: string;
  stepCode: string;
  stepName: string;
  stepStatus: string;
  startedAt?: string;
  completedAt?: string;
  inputData?: any;
  outputData?: any;
  errorMessage?: string;
  retryCount: number;
}

export interface WorkflowError {
  errorCode: string;
  errorMessage: string;
  userFriendlyMessage: string;
  failedStepCode?: string;
  failedAt?: string;
  errorDetails?: Record<string, any>;
}

export interface WorkflowMetadata {
  workflowCode: string;
  workflowName: string;
  version: string;
  startedBy?: string;
  startedAt: string;
  completedAt?: string;
  iRegistryId?: string;
  gProductId: string;
}

export interface GetWorkflowResultResponse {
  workflowInstanceId: string;
  workflowStatus: string;
  resultData?: WorkflowResultData;
  stepResults?: WorkflowStepResult[];
  error?: WorkflowError;
  metadata: WorkflowMetadata;
}

export interface GetWorkflowStepResultRequest {
  workflowInstanceId: string;
  stepCode: string;
  meta?: string; // JSON stringified
}

export interface GetWorkflowStepResultResponse {
  workflowInstanceId: string;
  workflowStatus: string;
  step: string; // JSON stringified
  execution: string; // JSON stringified
  data: string; // JSON stringified
  error: string | null; // JSON stringified
  metadata: string; // JSON stringified
}

// Parsed response interfaces
export interface StepInfo {
  stepId: string;
  stepCode: string;
  stepName: string;
  stepOrder: number;
  stepType: string;
  stepTypeCode: string;
  config: any;
}

export interface ExecutionInfo {
  status: string;
  statusName: string;
  startedAt: string | null;
  completedAt: string | null;
  executionDuration: number | null;
  retryCount: number;
}

export interface StepData {
  inputData: any;
  outputData: any;
}

export interface StepError {
  errorMessage: string;
  errorCode: string;
  userFriendlyMessage: string;
}

export interface StepMetadata {
  createdAt: string | null;
  updatedAt: string | null;
}

export interface ParsedWorkflowStepResult {
  workflowInstanceId: string;
  workflowStatus: string;
  step: StepInfo;
  execution: ExecutionInfo;
  data: StepData;
  error: StepError | null;
  metadata: StepMetadata;
}