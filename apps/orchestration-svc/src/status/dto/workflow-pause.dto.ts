

export class StepStatusRequest {
  stepInstanceId: string;
}

export class StepStatusResponse {
  status: string;
  outputDataJson?: string;
  errorMessage?: string;
  startedAt?: string;
  completedAt?: string;
}

// Workflow Status Classes
export class WorkflowStatusRequest {
  workflowInstanceId: string;
}

export class WorkflowStatusResponse {
  status: string;
  startedAt?: string;
  completedAt?: string;
  totalSteps: number;
  completedSteps: number;
  failedSteps: number;
  pendingSteps: number;
  contextDataJson?: string;
}

// Get Status (Detailed) Classes

export class GetStatusRequest {
  id: string;
  metaJson?: string;
}

export class CurrentStepInfo {
  stepCode: string;
  stepName: string;
  stepOrder: number;
  stepStatus: string | null;
}

export class GetStatusResponse {
  workflowInstanceId: string;
  workflowCode: string | null;
  workflowStatus: string | null;
  workflowStatusCode: string | null;
  currentStepCode: string | null;
  currentStepOrder: number | null;
  currentStepStatus: string | null;
  completionPercentage: number;
  elapsedTime: number;
  estimatedTime: number;
  currentStepJson?: string;
  nextActionJson?: string;
  totalSteps: number;
  stepsJson: string;
  errors: string | null;
}

// Get Current Step Classes

export class GetCurrentStepRequest {
  id: string;
  metaJson?: string;
}

export class StepDetails {
  stepCode: string;
  stepName: string;
  stepOrder: number;
  config: any;
  stepStatus: string | null;
  elapsedTime: number;
  estimatedTime: number;
  inputData: any;
  retryCount: number;
}

export class GetCurrentStepResponse {
  workflowInstanceId: string;
  stepJson?: string;
  totalSteps: number;
  stepsJson: string;
}

// Workflow Control Classes

export class WorkflowPause {
  id: string;
  pausedBy?: string;
  pauseReason?: string;
  IDV?: number;
  ZEOptedInPreviousPolicy?: string;
}

export class WorkflowPauseResponse {
  workflowInstanceId: string;
  workflowStatus: string;
  currentStepCode: string | null;
  currentStepName: string | null;
  currentStepOrder: number | null;
  currentStepStatus: string | null;
}

export class WorkflowResume {
  id: string;
  resumedBy?: string;
  resumeReason?: string;
  workFlowInPut?: any; // New data to merge into context
}

export class WorkflowResumeResponse {
  workflowInstanceId: string;
  workflowStatus: string;
  currentStepCode: string;
  currentStepName: string;
  currentStepOrder: number;
  currentStepStatus: string;
}

export class WorkflowCancel {
  id: string;
  cancelledBy: string;
  cancelReason?: string;
}

export class WorkflowCancelResponse {
  workflowInstanceId: string;
  workflowStatus: string;
  currentStepCode: string | null;
}

export class WorkflowComplete {
  id: string;
  stepStatus?: string;
  workflowInput: any;
}

export class WorkflowCompleteResponse {
  workflowInstanceId: string;
  workflowStatus: string;
  currentStepCode: string;
  currentStepName: string;
  currentStepOrder: number;
  currentStepStatus: string;
}

// Workflow Result Classes

export class GetWorkflowResultRequest {
  workflowInstanceId: string;
  includeStepDetails?: boolean;
  includeContextData?: boolean;
  metaJson?: string;
}

export class WorkflowResultData {
  businessData: Record<string, any>;
  entityType?: string;
  entityId?: string;
}

export class WorkflowStepResult {
  workflowStepId: string;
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

export class WorkflowError {
  errorCode: string;
  errorMessage: string;
  userFriendlyMessage: string;
  failedStepCode?: string;
  failedAt?: string;
  errorDetails?: Record<string, any>;
}

export class WorkflowMetadata {
  workflowCode: string;
  workflowName: string;
  version: string;
  startedBy?: string;
  startedAt: string;
  completedAt?: string;
  iRegistryId?: string;
  gProductId: string;
}

// export class GetWorkflowResultResponse {
//   workflowInstanceId: string;
//   workflowStatus: string;
//   resultData?: WorkflowResultData;
//   stepResults?: WorkflowStepResult[];
//   error?: WorkflowError;
//   metadata: WorkflowMetadata;
// }
export interface GetWorkflowResultResponse {
  workflowInstanceId: string;
  workflowStatus:     string;

  // ✅ ADD THIS
  completedStepOutputs?: Array<{
    stepCode:    string | null;
    stepName:    string | null;
    stepOrder:   number | null;
    completedAt: string | null;
    outputData:  any;
  }>;

  resultData?: {
    businessData: any;
    entityType:   string | undefined;
    entityId?:    string | null;
    ncbPercent: number | null; 
    policyDetails: Record<string, any> | null;
    riskDetails: Record<string, any> | null; 
  };
  metadata?:    WorkflowMetadata;
  stepResults?: WorkflowStepResult[];
  error?:       WorkflowError;   // used by buildErrorResponse
  entityId?: string; 
}
export class GetWorkflowResultResponseGrpc {
  workflowInstanceId: string;
  workflowStatus: string;
  resultDataJson?: string;
  stepResultsJson?: string;
  errorJson?: string;
  metadataJson: string;
}

// Workflow Step Result Classes


export class GetWorkflowStepResultRequest {
  workflowInstanceId: string;
  stepCode: string;
  metaJson?: string;
}

export class WorkflowStepInfo {
  workflowStepId: string;
  stepCode: string;
  stepName: string;
  stepOrder: number;
  stepType: string | null;
  stepTypeCode: string | null;
  config: any;
}

export class WorkflowStepExecution {
  status: string | null;
  statusName: string | null;
  startedAt: string | null;
  completedAt: string | null;
  executionDuration: number | null;
  retryCount: number;
}

export class WorkflowStepData {
  inputData: any | null;
  outputData: any | null;
}

export class WorkflowStepErrorInfo {
  errorMessage: string;
  errorCode: string;
  userFriendlyMessage: string;
}

export class WorkflowStepMetadata {
  createdAt: string | null;
  updatedAt: string | null;
}

export class GetWorkflowStepResultResponse {
  workflowInstanceId: string;
  workflowStatus: string;
  step: WorkflowStepInfo;
  execution: WorkflowStepExecution;
  data: WorkflowStepData;
  error: WorkflowStepErrorInfo | null;
  metadata: WorkflowStepMetadata;
}

export class GetWorkflowStepResultResponseGrpc {
  workflowInstanceId: string;
  workflowStatus: string;
  stepJson: string;
  executionJson: string;
  dataJson: string;
  errorJson?: string;
  metadataJson: string;
}