import { ApiProperty } from "@nestjs/swagger/dist";
import { IsNotEmpty, IsObject, IsOptional, IsString } from "class-validator";

export class WorkflowPauseDto{
   @ApiProperty({ example: 'user-uuid', description: 'User ID' })
  @IsString()
  @IsNotEmpty({ message: 'pausedBy is required' })
  pausedBy: string;

  @ApiProperty({ example: 'Waiting for approval', required: false })
  @IsOptional()
  @IsString()
  pausedReason?: string;
}


export class WorkflowResumeDto{
   @ApiProperty({ example: 'user-uuid', description: 'User ID' })
  @IsString()
  @IsNotEmpty({ message: 'resumedBy is required' })
  resumedBy: string;

  @ApiProperty({ example: 'Paused due to dependency issue', required: false })
  @IsOptional()
  @IsString()
  resumeReason?: string;
}

export class WorkflowCancel {
 
  @ApiProperty({ example: 'user-uuid' })
  @IsString()
  @IsNotEmpty()
  cancelledBy: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  cancelReason?: string;
}

export class WorkflowCompleteDto {
  @ApiProperty({ example: 'user-uuid', description: 'User who completed the step' })
  @IsString()
  @IsNotEmpty({ message: 'completedBy is required' })
  completedBy: string;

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
