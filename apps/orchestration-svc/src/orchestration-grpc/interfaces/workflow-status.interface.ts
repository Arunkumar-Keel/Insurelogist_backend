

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

// ============================================
// Get Status (Detailed) Classes
// ============================================

export class GetStatusRequest {
  id: string;
  metaJson?: string;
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

// ============================================
// Get Current Step Classes
// ============================================

export class GetCurrentStepRequest {
  id: string;
  metaJson?: string;
}

export class GetCurrentStepResponse {
  workflowInstanceId: string;
  stepJson?: string;
  totalSteps: number;
  stepsJson: string;
}

// ============================================
// Workflow Control Classes
// ============================================

export class WorkflowPause {
  id: string;
  pausedBy?: string;
  pauseReason?: string;
  metaJson?: string;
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
  metaJson?: string;
  workFlowInPutJson?: string;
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
  metaJson?: string;
}

export class WorkflowCancelResponse {
  workflowInstanceId: string;
  workflowStatus: string;
  currentStepCode: string | null;
}

export class WorkflowComplete {
  id: string;
  stepStatus?: string;
  workflowInputJson: string;
  metaJson?: string;
}

export class WorkflowCompleteResponse {
  workflowInstanceId: string;
  workflowStatus: string;
  currentStepCode: string;
  currentStepName: string;
  currentStepOrder: number;
  currentStepStatus: string;
}

// ============================================
// Workflow Result Classes
// ============================================

export class GetWorkflowResultRequest {
  workflowInstanceId: string;
  includeStepDetails?: boolean;
  includeContextData?: boolean;
  metaJson?: string;
}

export class GetWorkflowResultResponseGrpc {
  workflowInstanceId: string;
  workflowStatus: string;
  resultDataJson?: string;
  stepResultsJson?: string;
  errorJson?: string;
  metadataJson: string;
    completedStepOutputsJson ?:string;

}

export class GetWorkflowStepResultRequest {
  workflowInstanceId: string;
  stepCode: string;
  metaJson?: string;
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