import { ApiProperty } from "@nestjs/swagger/dist";
import { Type } from "class-transformer";
import { IsArray, IsBoolean, IsNotEmpty, IsNumber, IsObject, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
export class AddonDto {
  @ApiProperty({
    example: 'fbbb186b-60d5-4348-a744-1abb5af3e076',
  })
  @IsString()
  id: string;

  @ApiProperty({
    example: 10000,
    required: false,
  })
  @IsOptional()
  value?: any;
}

export class DiscountDto {
  @ApiProperty({
    example: '61986aea-99f9-4ce0-903c-38a11de0c108',
  })
  @IsString()
  id: string;

  @ApiProperty({
    example: 10,
    required: false,
    description: 'Discount percentage/value',
  })
  @IsOptional()
  value?: any;
}
export class CoverageDto {
  @ApiProperty({
    example: '5e4b7f34-3660-4d37-a94d-011c3a47b819',
  })
  @IsString()
  id: string;

  @ApiProperty({
    example: '10000',
    required: false,
  })
  @IsOptional()
  value?: any;
}
export class WorkflowPauseDto{
  

  @ApiProperty({ example: 'Waiting for approval', required: false })
  @IsOptional()
  @IsString()
  pausedReason?: string;
@ApiProperty({
    example: false,
    required: false,
  })
  @IsOptional()
  CPACover?: Boolean;

 @ApiProperty({ example: 364711, required: false })
  @IsOptional()
  @IsNumber()
  IDV?: number;
  @ApiProperty({
  type: [DiscountDto],
  required: false,
  example: [
    {
      id: '61986aea-99f9-4ce0-903c-38a11de0c108',
      value: 10,
    },
  ],
})
@IsOptional()
@IsArray()
@ValidateNested({ each: true })
@Type(() => DiscountDto)
discounts?: DiscountDto[];
 @ApiProperty({
    type: [AddonDto],
    required: false,
    example: [
      {
        id: 'fbbb186b-60d5-4348-a744-1abb5af3e076',
      },
      {
        id: '67ab28e6-97c5-42c2-912c-23eb7a349388',
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddonDto)
  addons?: AddonDto[];
   @ApiProperty({
    type: [CoverageDto],
    required: false,
    example: [
      {
        id: '5e4b7f34-3660-4d37-a94d-011c3a47b819',
        value: 10000,
      },
      {
        id: '5d20b001-d248-49ac-830c-d318a65a76b2',
        value: 'Bangladesh',
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CoverageDto)
  coverages?: CoverageDto[];

  @ApiProperty({
  example: false,
  required: false,
})
@IsOptional()
@IsBoolean()
cpaCoverWithInternalAgent?: boolean;

@ApiProperty({
  example: false,
  required: false,
})
@IsOptional()
@IsBoolean()
noEffectiveDrivingLicense?: boolean;

@ApiProperty({
  example: true,
  required: false,
})
@IsOptional()
@IsBoolean()
standalonePAPolicy?: boolean;

@ApiProperty({
  example: 'Yes',
  required: false,
})
@IsOptional()
ZEOptedInPreviousPolicy?: string | boolean;

}

export class WorkflowResumeDto {

  @ApiProperty({ example: 'Paused due to dependency issue', required: false })
  @IsOptional()
  @IsString()
  resumeReason?: string;

  @ApiProperty({
    description: 'New data to merge into context (e.g. form values)',
    example: { basicdetailAttribute: [{ firstNameParty: 'John' }] },
    required: false
  })
  @IsOptional()
  @IsObject()
  workFlowInPut?: Record<string, any>;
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