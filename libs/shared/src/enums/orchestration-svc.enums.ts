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
