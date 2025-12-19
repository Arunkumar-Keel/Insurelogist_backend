export interface WorkflowQueueMessage {
  workflowInstanceId: string;
  workflowCode: string;
  insurerRegistryId: string;
  inputData: Record<string, any>;
  priority?: number;
  metadata?: Record<string, any>;
}
