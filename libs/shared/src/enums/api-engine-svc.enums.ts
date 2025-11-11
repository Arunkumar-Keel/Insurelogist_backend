export enum IntegrationStatus {
  in_progress = 'in_progress',
  pending = 'pending',
  configured = 'configured',
  failed = 'failed',
  error = 'error',
}

export enum Environment {
  dev = 'dev',
  prod = 'prod',
  uat = 'uat',
}

export enum TransformFnCategory {
  string = 'string',
  date = 'date',
  numeric = 'numeric',
  boolean = 'boolean',
  json = 'json',
  array = 'array',
  object = 'object',
}

export enum DataDirection {
  request = 'request',
  response = 'response',
  both = 'both',
}

export enum OverlayType {
  add = 'add',
  override = 'override',
  remove = 'remove',
}

export enum CompatibilityMode {
  backward = 'backward',
  forward = 'forward',
  full = 'full',
  none = 'none',
}

export enum SchemaDependencyType {
  extends = 'extends',
  references = 'references',
  imports = 'imports',
  validates_with = 'validates_with',
}

export enum BindingContext {
  api_endpoint = 'api_endpoint',
  form_template = 'form_template',
  workflow_step = 'workflow_step',
}

export enum BindingTargetType {
  api_operation = 'api_operation',
  form_blueprint = 'form_blueprint',
  workflow = 'workflow',
}

export enum ValidationType {
  syntax = 'syntax',
  compatibility = 'compatibility',
  performance = 'performance',
}

export enum ValidationStatus {
  passed = 'passed',
  failed = 'failed',
  warning = 'warning',
}

export enum ChangeType {
  created = 'created',
  updated = 'updated',
  deprecated = 'deprecated',
  deleted = 'deleted',
}

export enum ApiProtocol {
  rest = 'rest',
  graphql = 'graphql',
  soap = 'soap',
  webhook = 'webhook',
}

export enum ApiStatus {
  active = 'active',
  inactive = 'inactive',
  deprecated = 'deprecated',
}

export enum AuthType {
  basic = 'basic',
  api_key = 'api_key',
  oauth2 = 'oauth2',
  jwt = 'jwt',
  other = 'other',
}

export enum GraphqlOperationType {
  query = 'query',
  mutation = 'mutation',
  subscription = 'subscription',
}

export enum HttpMethod {
  GET = 'GET',
  POST = 'POST',
  PUT = 'PUT',
  DELETE = 'DELETE',
  PATCH = 'PATCH',
  OPTIONS = 'OPTIONS',
}

export enum StepType {
  form = 'form',
  api_call = 'api_call',
  decision = 'decision',
  approval = 'approval',
  webhook = 'webhook',
}

export enum WorkflowDependencyType {
  prerequisite = 'prerequisite',
  conditional = 'conditional',
  parallel_join_all = 'parallel_join_all',
  parallel_join_any = 'parallel_join_any',
  event_wait = 'event_wait',
  webhook_callback = 'webhook_callback',
  approval_gate = 'approval_gate',
  data_ready = 'data_ready',
  sla_timeout = 'sla_timeout',
  error_gate = 'error_gate',
  manual_trigger = 'manual_trigger',
}

export enum BindingType {
  form_template = 'form_template',
  api_operation = 'api_operation',
  external_api = 'external_api',
  insurer_registry = 'insurer_registry',
}

export enum EntityType {
  quote = 'quote',
  proposal = 'proposal',
  claim = 'claim',
  policy = 'policy',
  customer = 'customer',
}

export enum WorkflowStatus {
  running = 'running',
  completed = 'completed',
  failed = 'failed',
  cancelled = 'cancelled',
  paused = 'paused',
}

export enum WorkflowStepStatus {
  pending = 'pending',
  running = 'running',
  completed = 'completed',
  failed = 'failed',
  skipped = 'skipped',
  cancelled = 'cancelled',
}
