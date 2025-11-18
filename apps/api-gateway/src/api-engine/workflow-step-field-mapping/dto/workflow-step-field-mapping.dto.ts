import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { DataDirection } from "@app/shared/enums/api-engine-svc.enums";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean, IsEnum, IsObject, IsOptional, IsString } from "class-validator";

export class CreateWorkflowStepFieldMappingDto {
    @ApiProperty({
        description: 'ID of the workflow step',
        example: 'a6c1dfb1-9ac2-4b53-bf9b-d01bc02db7f3',
    })
    @IsString()
    workflowStepId: string;

    @ApiProperty({
        description: 'ID of the field dictionary item',
        example: 'b1d3dfb1-4ac2-4b53-cf9b-d01bc02db7f3',
    })
    @IsString()
    fieldId: string;

    @ApiPropertyOptional({
        description: 'External field name (if mapping is to an external system)',
        example: 'external_policy_number',
    })
    @IsOptional()
    @IsString()
    externalField?: string;

    @ApiProperty({
        description: 'Direction of mapping (request or response)',
        enum: DataDirection,
        example: "request",
    })
    @IsEnum(DataDirection)
    direction: DataDirection;

    @ApiPropertyOptional({
        description: 'Optional mapping configuration in JSON format',
        example: { path: 'quote.vehicle.registration', type: 'string' },
    })
    @IsOptional()
    @IsObject()
    mappingConfig?: string;

    @ApiPropertyOptional({
        description: 'Whether this mapping is active',
        default: true,
    })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}

export class UpdateWorkflowStepFieldMappingDto {
    @ApiPropertyOptional({ example: 'a6c1dfb1-9ac2-4b53-bf9b-d01bc02db7f3' })
    @IsOptional()
    @IsString()
    workflowStepId?: string;

    @ApiPropertyOptional({ example: 'b1d3dfb1-4ac2-4b53-cf9b-d01bc02db7f3' })
    @IsOptional()
    @IsString()
    fieldId?: string;

    @ApiPropertyOptional({ example: 'external_policy_number' })
    @IsOptional()
    @IsString()
    externalField?: string;

    @ApiPropertyOptional({
        enum: DataDirection,
        example: "response",
    })
    @IsOptional()
    @IsEnum(DataDirection)
    direction?: DataDirection;

    @ApiPropertyOptional({
        example: { transform: 'number', targetKey: 'vehicle_age' },
    })
    @IsOptional()
    @IsObject()
    mappingConfig?:string;

    @ApiPropertyOptional({ default: true })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}


export class ListWorkflowStepFieldMappingDto extends PaginationDto {
    @ApiPropertyOptional({})
    @IsOptional()
    @IsString()
    workflowStepId?: string;

    @ApiPropertyOptional({})
    @IsOptional()
    @IsString()
    fieldId?: string;


}
