import { ApiProperty } from "@nestjs/swagger/dist";
import { IsNotEmpty, IsOptional, IsString } from "class-validator";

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
