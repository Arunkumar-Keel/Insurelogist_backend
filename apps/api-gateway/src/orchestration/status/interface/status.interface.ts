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