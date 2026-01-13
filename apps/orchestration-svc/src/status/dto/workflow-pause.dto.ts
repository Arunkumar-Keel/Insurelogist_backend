export class WorkflowPause{
    id:string;
    pausedBy:string;
    pausedReason?:string
}

export class WorkflowResume{
    id:string;
    resumedBy:string;
    resumeReason?:string
}

export class WorkflowCancel {
 
  id: string;
  cancelledBy: string;
  cancelReason?: string;
}

export class WorkflowComplete {
 
  id: string;
  stepStatus: string;
  workflowInput: any;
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

export class GetWorkflowResultResponse {
  workflowInstanceId: string;
  workflowStatus: string;
  resultData?: WorkflowResultData;
  stepResults?: WorkflowStepResult[];
  error?: WorkflowError;
  metadata: WorkflowMetadata;
}