import { WorkflowStepInstance , WorkflowStep } from "../handlers/api-call-handler/interfaces/types";

export interface IApiCallHandler {
  execute(
    workflowStepInstance: WorkflowStepInstance,
    workflowStep: WorkflowStep,
    inputData: Record<string, any>
  ): Promise<ApiCallExecutionResult>;
}

export interface ApiCallExecutionResult {
  success: boolean;
  outputData?: Record<string, any>;
  error?: ApiCallError;
  metadata: {
    duration: number;
    retryCount: number;
    statusCode?: number;
    timestamp: Date;
  };
}

export interface ApiCallError {
  code: string;
  technicalMessage: string;
  userMessage: string;
  retryable: boolean;
  details?: any;
}