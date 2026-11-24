export interface ApiOperationConfig {
  id: string;
  apiRegistryId: string;
  apiEndpointId: string;
  operationCode: string;
  apiCategoryId: string;
  protocolId: string;
  httpMethodId?: string;
  graphqlOperationTypeId?: string;
  soapAction?: string;
  reqTemplate?: string;
  pathTemplate?: string;
  requestSchemaId?: string;
  responseSchemaId?: string;
  headersConfig?: Record<string, string>;
  requiresEncryption?: boolean;
  encryptionLayers?: string | Record<string, any> | string[];
}

export interface ApiEndpointConfig {
  id: string;
  apiRegistryId: string;
  environmentId: string;
  endpointUrl: string;
  protocolId: string;
  wsdlUrl?: string;
  authTypeId?: string;
  authConfig?: {
    authConfigId?: string;
    token?: string;
    username?: string;
    password?: string;
    apiKey?: string;
    headerName?: string;
  };
  timeoutMs?: number;
  retryPolicy?: RetryPolicyConfig;
  operationsConfig?: string | Record<string, any>;
}

export interface RetryPolicyConfig {
  maxRetries?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  backoffMultiplier?: number;
}

export interface HttpResponse {
  statusCode: number;
  headers: Record<string, any>;
  body: any;
  duration: number;
  retryCount?: number;
  metadata?: Record<string, any>;
  isSoapFault?: boolean;
}

export interface WorkflowStepInstance {
  id: string;
  workflowInstanceId: string;
  workflowStepId: string;
  stepStatusId: string;
  inputData?: Record<string, any>;
  outputData?: Record<string, any>;
  retryCount?: number;
  instanceKey?: string;
}

export interface WorkflowStep {
  id: string;
  stepCode: string;
  stepName: string;
  stepTypeId: string;
  config?: any;
  workflowInstanceId:string
}
