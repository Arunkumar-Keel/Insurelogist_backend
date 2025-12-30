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
