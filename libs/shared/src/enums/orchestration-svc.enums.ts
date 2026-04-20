export enum WorkflowStatus {
  running = 'running',
  processing = 'processing',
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

export enum ScheduledJobStatus {
  success = 'success',
  failed = 'failed',
  skipped = 'skipped',
  running = 'running',
}

export enum KeyType {
  rsa_public = 'rsa_public',
  rsa_private = 'rsa_private',
  aes_symmetric = 'aes_symmetric',
  signing_key = 'signing_key',
}

export enum KeyOwner {
  self = 'self',
  provider = 'provider',
}
