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