import { BindingTargetType, Environment } from "@app/shared/enums/api-engine-svc.enums";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger/dist";
import { IsOptional } from "class-validator";

export class CreateSchemaBindingDto {
    @ApiProperty({
        description: 'Unique identifier of the schema',
        example: 'schema_12345',
    })
    schemaId: string;

    @ApiProperty({
        description: 'Context in which this schema is bound (e.g., request, response, etc.)',
        example: 'request',
    })
    bindingContext: string;

    @ApiProperty({
        description: 'Target ID where this schema is bound (e.g., API endpoint, model ID, etc.)',
        enum: BindingTargetType,
        example: 'api_operation',
    })
    bindingTargetId: BindingTargetType;

    @ApiProperty({
        description: 'Specifies the target type (e.g., service, component, etc.)',
        example: 'service',
    })
    bindingTargetType: string;

    @ApiProperty({
        description: 'Deployment environment associated with this schema binding',
        enum: Environment,
        example: 'production',
    })
    environment: Environment;

    @ApiPropertyOptional({
        description: 'Specific version of the schema pinned to this binding',
        example: 'v1.2.0',
    })
    versionPinned?: string;

    @ApiPropertyOptional({
        description: 'Reference to the API engine key-value store, if applicable',
        example: 'store_98765',
    })
    apiEngineKeyValueStoreId?: string;

    @ApiProperty({
        description: 'Indicates whether the binding is currently active',
        example: true,
    })
    isActive: boolean;
}

export class UpdateSchemaBindingDto {
    @ApiProperty({
        description: 'Unique identifier of the schema',
        example: 'schema_12345',
    })
    @IsOptional()

    schemaId: string;

    @ApiProperty({
        description: 'Context in which this schema is bound (e.g., request, response, etc.)',
        example: 'request',
    })
    @IsOptional()

    bindingContext: string;

    @ApiProperty({
        description: 'Target ID where this schema is bound (e.g., API endpoint, model ID, etc.)',
        enum: BindingTargetType,
        example: 'API_ENDPOINT',
    })
    @IsOptional()

    bindingTargetId: BindingTargetType;

    @ApiProperty({
        description: 'Specifies the target type (e.g., service, component, etc.)',
        example: 'service',
    })
    @IsOptional()

    bindingTargetType: string;

    @ApiProperty({
        description: 'Deployment environment associated with this schema binding',
        enum: Environment,
        example: 'production',
    })
    environment: Environment;

    @ApiPropertyOptional({
        description: 'Specific version of the schema pinned to this binding',
        example: 'v1.2.0',
    })
    @IsOptional()

    versionPinned?: string;

    @ApiPropertyOptional({
        description: 'Reference to the API engine key-value store, if applicable',
        example: 'store_98765',
    })
    @IsOptional()

    apiEngineKeyValueStoreId?: string;

    @ApiProperty({
        description: 'Indicates whether the binding is currently active',
        example: true,
    })
    @IsOptional()

    isActive: boolean;


}