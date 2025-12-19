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