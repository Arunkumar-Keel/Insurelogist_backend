import {
  IsString,
  IsNotEmpty,
  IsObject,
  IsOptional,
} from "class-validator";
import { Transform } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";


export class CreateWorkflowDto {
  @ApiProperty({ 
    description: "Workflow code identifier from WorkflowDictionary",
    example: "POLICY_CREATION"
  })
  @IsString()
  @IsNotEmpty()
  workflowCode: string;

  @ApiPropertyOptional({ 
    description: "Insurer ID (optional - if not provided, uses base workflow)",
    example: "ins-reg-123"
  })
  @IsString()
  @IsOptional()
  insurerId?: string;

  @ApiPropertyOptional({ 
    description: "Entity type for workflow tracking",
  })
  @IsString()
  @IsOptional()
  entityTypeId?: string;

  @ApiPropertyOptional({ 
    description: "Entity ID (e.g., quote ID, policy ID) - required if entityType is provided",
    example: "Q-2024-001"
  })
  @IsString()
  @IsOptional()
  entityId?: string;

  @ApiPropertyOptional({ 
    description: "Insurer-provided reference (e.g., quoteId, proposalId)",
    example: "GHI_QUOTE_12345"
  })
  @IsString()
  @IsOptional()
  instanceKey?: string;

  @ApiProperty({ 
    description: "Workflow input data",
    example: {
      customerName: "John Doe",
      vehicleNumber: "MH01AB1234",
      premium: 10000
    }
  })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch (e) {
        return value;
      }
    }
    return value;
  })
  @IsObject()
  @IsOptional()
  workFlowInPut: Record<string, any>;

  @ApiPropertyOptional({ 
    description: "Additional metadata for workflow execution",
    example: {
      source: "web",
      channel: "direct"
    }
  })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch (e) {
        return value;
      }
    }
    return value;
  })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;

  @ApiPropertyOptional({
    description: "Optional file upload for the workflow",
    type: "string",
    format: "binary",
  })
  @IsOptional()
  file?: any;
}

export class GetGhiDomainDto {
  @ApiProperty({
    description: "Product code for the domain details request",
    example: "GXGLXYPRMS"
  })
  @IsString()
  @IsNotEmpty()
  productCode: string;

  @ApiProperty({
    description: "Domain name identifier",
    example: "PLNTYP"
  })
  @IsString()
  @IsNotEmpty()
  domainName: string;
}