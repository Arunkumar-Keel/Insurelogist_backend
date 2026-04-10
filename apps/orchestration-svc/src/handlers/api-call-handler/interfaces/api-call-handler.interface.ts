import { WorkflowStep, WorkflowStepInstance } from "./types";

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
    transformedRequest?: any;
    duration: number;
    retryCount: number;
    statusCode?: number;
    timestamp: Date;
  };
}

export interface ApiCallError {
  code: string;
  message: string;
  userMessage: string;
  retryable: boolean;
  details?: any;
}