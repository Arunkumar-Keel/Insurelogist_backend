import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean, IsObject, IsOptional, IsString } from "class-validator";

export class CreateWorkflowBindingDto {
  @ApiProperty({ description: 'ID of the schema that has a dependency',example: 'a6c1dfb1-9ac2-4b53-bf9b-d01bc02db7f3', })
  @IsString()
  workflowStepId: string;

 
  @ApiProperty({
    description: 'Type of the binding',
    example: 'form_template', 
  })
  @IsString()
  bindingTypeId: string;

  @ApiProperty({
    description: 'Unique identifier for the selected binding type',
    example: 'schema_12345',
  })
  @IsString()
  bindingId: string;

  @ApiPropertyOptional({
    description: 'Configuration for the binding in JSON format',
    example: {
      url: 'https://example.com/api',
      retries: 3,
    },
  })
  @IsOptional()
  @IsObject()
  bindingConfig?: string;

  @ApiProperty({
    description: 'Deployment environment associated with this workflow binding',
    example: 'uat',
  })
  @IsString()
  environmentId: string;

  @ApiPropertyOptional({
    description: 'Whether this binding is active',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateWorkflowBindingDto {
  @ApiPropertyOptional({
    description: 'ID of the workflow step to which this binding belongs',
    example: 'a6c1dfb1-9ac2-4b53-bf9b-d01bc02db7f3',
  })
  @IsOptional()
  @IsString()
  workflowStepId?: string;

  @ApiPropertyOptional({
    description: 'Type of the binding',
    example: 'form_template',
  })
  @IsOptional()
  @IsString()
  bindingTypeId?: string;

  @ApiPropertyOptional({
    description: 'Unique identifier for the selected binding type',
    example: 'schema_12345',
  })
  @IsOptional()
  @IsString()
  bindingId?: string;

  @ApiPropertyOptional({
    description: 'Configuration JSON for the binding',
    example: {
      url: 'https://example.com/api',
      retries: 3,
    },
  })
  @IsOptional()
  @IsObject()
  bindingConfig?: string;

  @ApiPropertyOptional({
    description: 'Deployment environment associated with this workflow binding',
    example: 'uat',
  })
  @IsOptional()
  @IsString()
  environmentId?: string;

  @ApiPropertyOptional({
    description: 'Whether this binding is active',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ListWorkflowBindingDto extends PaginationDto{
   @ApiPropertyOptional({
    description: 'ID of the workflow step to which this binding belongs',
  })
  @IsOptional()
  @IsString()
  workflowStepId?: string; 
  @ApiPropertyOptional({
    description: 'Unique identifier for the selected binding type',
  })
  @IsOptional()
  @IsString()
  bindingId?: string;

   @ApiPropertyOptional({
    description: 'ID of the workflow step to which this binding belongs',
  })
  @IsOptional()
  @IsString()
  bindingTypeId?: string;

   @ApiPropertyOptional({
    description: 'ID of the Environment',
  })
  @IsOptional()
  @IsString()
  environmentId?: string;
}