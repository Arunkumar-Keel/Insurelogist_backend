import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { SchemaDependencyType } from '@app/shared/enums/api-engine-svc.enums';

export class CreateSchemaDependencyDto {
  @ApiProperty({ description: 'ID of the schema that has a dependency', example: 'schema_123', })
  @IsString()
  schemaId: string;

  @ApiProperty({ description: 'ID of the schema this schema depends on', example: 'schema_987', })
  @IsString()
  dependsOnSchemaId: string;

  @ApiProperty({ description: 'Type of the dependency (e.g., HARD, SOFT)', example: "extends" })
  @IsString()
  dependencyTypeId: string;

  @ApiPropertyOptional({ description: 'Optional version constraint for the dependency', example: '^2.0.0', })
  @IsString()
  @IsOptional()
  versionConstraint?: string;

  @ApiPropertyOptional({ description: 'Whether this dependency is required', default: true })
  @IsBoolean()
  @IsOptional()
  isRequired?: boolean;

  @ApiPropertyOptional({ description: 'Whether this dependency is active', default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class UpdateSchemaDependencyDto {
  @ApiPropertyOptional({ description: 'ID of the schema that has a dependency', example: 'schema_123', })
  @IsString()
  @IsOptional()
  schemaId?: string;

  @ApiPropertyOptional({ description: 'ID of the schema this schema depends on', example: 'schema_987', })
  @IsString()
  @IsOptional()
  dependsOnSchemaId?: string;

  @ApiPropertyOptional({ description: 'Type of the dependency (e.g., HARD, SOFT)', example: "extends" })
  @IsOptional()
  @IsString()
  dependencyTypeId: string;
  @ApiPropertyOptional({ description: 'Optional version constraint for the dependency', example: '~1.5.0', })
  @IsString()
  @IsOptional()
  versionConstraint?: string;

  @ApiPropertyOptional({ description: 'Whether this dependency is required', default: true })
  @IsBoolean()
  @IsOptional()
  isRequired?: boolean;

  @ApiPropertyOptional({ description: 'Whether this dependency is active', default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class ListSchemaDependencyDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'ID of the schema that has a dependency', required: false })
  @IsString()
  @IsOptional()
  schemaId?: string;

  @ApiPropertyOptional({ description: 'ID of the schema this schema depends on', required: false })
  @IsString()
  @IsOptional()
  dependsOnSchemaId?: string;
    @ApiPropertyOptional({ description: 'ID of the depencency type', required: false })
  @IsString()
  @IsOptional()
  dependencyTypeId?:string
}