import { ApiProperty } from "@nestjs/swagger/dist";
import { IsBoolean, IsNotEmpty, IsNumber, IsObject, IsOptional, IsString, IsUUID } from "class-validator";

export class WorkflowPauseDto{
  

  @ApiProperty({ example: 'Waiting for approval', required: false })
  @IsOptional()
  @IsString()
  pausedReason?: string;


 @ApiProperty({ example: 364711, required: false })
  @IsOptional()
  @IsNumber()
  IDV?: number;

}

export class WorkflowResumeDto{
  
  @ApiProperty({ example: 'Paused due to dependency issue', required: false })
  @IsOptional()
  @IsString()
  resumeReason?: string;
}

export class WorkflowCancel {
 
 

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  cancelReason?: string;
}

export class WorkflowCompleteDto {
  
  @ApiProperty({
    description: 'Output data from user-task (stored as step output)',
    example: { approved: true, comments: 'Looks good' },
  })
  @IsNotEmpty({ message: 'workflowInput is required' })
  @IsObject()
  workflowInput: Record<string, any>;

  @ApiProperty({
    example: 'User approved the task',
    required: false,
  })
  @IsOptional()
  @IsString()
  completionReason?: string;
}



export class GetWorkflowResultRequestDto {
  @ApiProperty({
    description: 'Workflow instance UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsString()
  workflowInstanceId: string;

  @ApiProperty({
    description: 'Include detailed step information',
    default: false,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  includeStepDetails?: boolean;

  @ApiProperty({
    description: 'Include context data in response',
    default: false,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  includeContextData?: boolean;
}


export class GetWorkflowStepResultDto {
  @ApiProperty({
    example: 'wf-instance-123',
    description: 'Workflow instance ID',
  })
  @IsString()
  @IsNotEmpty({ message: 'workflowInstanceId is required' })
  workflowInstanceId: string;

  @ApiProperty({
    example: 'VALIDATE_CUSTOMER',
    description: 'Step code to get result for',
  })
  @IsString()
  @IsNotEmpty({ message: 'stepCode is required' })
  stepCode: string;
}