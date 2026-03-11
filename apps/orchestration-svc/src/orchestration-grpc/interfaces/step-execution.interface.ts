
export class StepExecutionRequest {
  workflowInstanceId: string;
  stepId: string;
  stepInstanceId: string;
  stepCode: string;
  stepType: string;
  inputJson: string;
  executionContextJson: string;
  configJson: string;
  isOptional: boolean;
  retryCount: number;
}

export class StepExecutionError {
  code: string;
  message: string;
  userMessage?: string;
  retryable?: boolean;
  detailsJson?: string;
}

export class StepExecutionMetadata {
  durationMs: number;
  retryCount: number;
  statusCode?: number;
  timestamp: string;
}

export class StepExecutionResponse {
  success: boolean;
  outputDataJson?: string;
  error?: StepExecutionError;
  metadata?: StepExecutionMetadata;
}