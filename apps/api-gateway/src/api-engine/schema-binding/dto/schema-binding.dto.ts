import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { BindingContext, BindingTargetType, Environment } from "@app/shared/enums/api-engine-svc.enums";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger/dist";
import { IsBoolean, IsEnum, IsOptional, IsString } from "class-validator";



export class CreateSchemaBindingDto {
  @ApiProperty({
    description: 'Unique identifier of the schema',
    example: 'schema_12345',
  })
  @IsString()
  schemaId: string;

  @ApiProperty({
    description: 'Context in which this schema is bound ',
    example: 'api_endpoint',
  })
  @IsString()
  @IsEnum(BindingContext)
  bindingContext: BindingContext;

  @ApiProperty({
    description: 'Target ID where this schema is bound (e.g., API endpoint, model ID, etc.)',
    example: 'typeId',
  })
  @IsString()
  bindingTargetId: string;

  @ApiProperty({
    description: 'Specifies the target type (e.g., service, component, etc.)',
    example: 'api_operation',
  })
  @IsString()
  @IsEnum(BindingTargetType)
  bindingTargetType: BindingTargetType;

  @ApiProperty({
    description: 'Deployment environment associated with this schema binding',
    enum: Environment,
    example: 'uat',
  })
  @IsEnum(Environment)
  environment: Environment;

  @ApiPropertyOptional({
    description: 'Specific version of the schema pinned to this binding',
    example: 'v1.2.0',
  })
  @IsOptional()
  @IsString()
  versionPinned?: string;

  @ApiPropertyOptional({
    description: 'Reference to the API engine key-value store, if applicable',
    example: 'store_98765',
  })
  @IsOptional()
  @IsString()
  apiEngineKeyValueStoreId?: string;

  @ApiProperty({
    description: 'Indicates whether the binding is currently active',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive: boolean;
}


export class UpdateSchemaBindingDto {
  @ApiPropertyOptional({
    description: 'Unique identifier of the schema',
    example: 'schema_12345',
  })
  @IsOptional()
  @IsString()
  schemaId?: string;

  @ApiPropertyOptional({
    description: 'Context in which this schema is bound',
    example: 'api_endpoint',
    enum: BindingContext,
  })
  @IsOptional()
  @IsEnum(BindingContext)
  bindingContext?: BindingContext;

  @ApiPropertyOptional({
    description: 'Target ID where this schema is bound (e.g., API endpoint, model ID, etc.)',
    example: 'typeId',
  })
  @IsOptional()
  @IsString()
  bindingTargetId?: string;

  @ApiPropertyOptional({
    description: 'Specifies the target type (e.g., service, component, etc.)',
    example: 'api_operation',
  })
  @IsOptional()
  @IsEnum(BindingTargetType)
  bindingTargetType?: BindingTargetType;

  @ApiPropertyOptional({
    description: 'Deployment environment associated with this schema binding',
    enum: Environment,
    example: 'uat',
  })
  @IsOptional()
  @IsEnum(Environment)
  environment?: Environment;

  @ApiPropertyOptional({
    description: 'Specific version of the schema pinned to this binding',
    example: 'v1.2.0',
  })
  @IsOptional()
  @IsString()
  versionPinned?: string;

  @ApiPropertyOptional({
    description: 'Reference to the API engine key-value store, if applicable',
    example: 'store_98765',
  })
  @IsOptional()
  @IsString()
  apiEngineKeyValueStoreId?: string;

  @ApiPropertyOptional({
    description: 'Indicates whether the binding is currently active',
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ListSchemaBindingDto extends PaginationDto{
   @ApiPropertyOptional({
    description: 'Reference to the API engine key-value store, if applicable',
  })
  @IsOptional()
  @IsString()
  apiEngineKeyValueStoreId?: string;

   @ApiPropertyOptional({
    description: 'Unique identifier of the schema',
  })
  @IsOptional()
  @IsString()
  schemaId?: string;
@ApiPropertyOptional({
    description: 'Target ID where this schema is bound (e.g., API endpoint, model ID, etc.)',
  })
  @IsOptional()
  @IsString()
  bindingTargetId?: string;

}