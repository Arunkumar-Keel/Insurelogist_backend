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
