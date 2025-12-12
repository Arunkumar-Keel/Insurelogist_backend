import {
  IsString,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsEnum,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export enum EntityType {
  QUOTE = 'quote',
  PROPOSAL = 'proposal',
  CLAIM = 'claim',
  POLICY = 'policy',
  CUSTOMER = 'customer'
}

export class CreateWorkflowDto {
  @ApiProperty({ 
    description: "Workflow code identifier from WorkflowDictionary",
    example: "POLICY_CREATION"
  })
  @IsString()
  @IsNotEmpty()
  workflowCode: string;

  @ApiPropertyOptional({ 
    description: "Insurer Registry ID (optional - if not provided, uses base workflow)",
    example: "ins-reg-123"
  })
  @IsString()
  @IsOptional()
  insurerRegistryId?: string;

  @ApiPropertyOptional({ 
    description: "Entity type for workflow tracking",
    enum: EntityType,
    example: EntityType.QUOTE
  })
  @IsEnum(EntityType)
  @IsOptional()
  entityType?: EntityType;

  @ApiPropertyOptional({ 
    description: "Entity ID (e.g., quote ID, policy ID) - required if entityType is provided",
    example: "Q-2024-001"
  })
  @IsString()
  @IsOptional()
  entityId?: string;

  @ApiProperty({ 
    description: "Workflow input data",
    example: {
      customerName: "John Doe",
      vehicleNumber: "MH01AB1234",
      premium: 10000
    }
  })
  @IsObject()
  @IsNotEmpty({ message: "inputData must not be empty" })
  inputData: Record<string, any>;

  @ApiPropertyOptional({ 
    description: "Additional metadata for workflow execution",
    example: {
      source: "web",
      channel: "direct"
    }
  })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}