export interface Status{
     workflowInstanceId:string;
     workflowCode:string;
     currentStepCode:string;
     currentStepStatus:string;
     currentStepOrder:number;
     totalSteps:number;
     completionPercentage:string;
     elapsedTime:string;
     estimatedTime:string;
     steps:string;
     nextAction:string;
     errors:string;
}


export interface PauseWorkflowRequest {
  id: string;
  pausedBy: string;
  pausedReason?: string;
  meta?: Record<string, any>;
}

export interface WorkflowCompleteGrpcPayload {
  id: string;
  completedBy: string;
  workflowInput: string; 
  completionReason?: string;
  meta?: Record<string, any>;
}

