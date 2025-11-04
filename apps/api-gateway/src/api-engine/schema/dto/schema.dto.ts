import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsEnum,
  IsDateString,
  IsObject,
} from 'class-validator';
import { Prisma } from "@prisma/client-api-engine";
import { Type } from 'class-transformer';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';

export enum SchemaType {
  REQUEST = 'request',
  RESPONSE = 'response',
  NOTIFICATION = 'notification',
}

export enum CompatibilityMode {
  BACKWARD = 'backward',
  FORWARD = 'forward',
  FULL = 'full',
  NONE = 'none',
}

export class CreateSchemaDto {
  @ApiProperty({ example: 'motor_quote_request' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'motor' })
  @IsString()
  lobId: string;

  @ApiProperty({ example: 'uuid-of-api-category', required: false })
  @IsOptional()
  @IsString()
  apiCategoryId?: string;

  @ApiProperty({ enum: SchemaType, example: SchemaType.REQUEST })
  @IsEnum(SchemaType)
  schemaType: SchemaType;

  @ApiProperty({ example: '1.0.0', description: 'Semantic versioning format' })
  @IsString()
  version: string;

   @ApiProperty({
    type: 'object',
    description: 'Full JSON schema definition for this API',
    example: {
      type: 'object',
      properties: {
        vehicleNumber: { type: 'TN10AB1234' },
        insuredName: { type: 'Arun' },
      },
      required: ['vehicleNumber', 'insuredName'],
    },
    additionalProperties: true, 
  })
  @IsObject()
  @Type(() => Object)
  jsonSchema: Prisma.JsonValue;

  @ApiProperty({
    enum: CompatibilityMode,
    default: CompatibilityMode.BACKWARD,
  })
  @IsOptional()
  @IsEnum(CompatibilityMode)
  compatibilityMode?: CompatibilityMode = CompatibilityMode.BACKWARD;

  @ApiProperty({ example: '2025-01-01T00:00:00.000Z' })
  @IsDateString()
  effectiveFrom: string;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', required: false })
  @IsOptional()
  @IsDateString()
  effectiveTo?: string;

  @ApiProperty({ example: true, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean ;

}

export class UpdateSchemaDto {
  @ApiProperty({ example: 'motor_quote_request' })
  @IsString()
  @IsOptional()
  name: string;

  @ApiProperty({ example: 'motor' })
  @IsString()
  @IsOptional()
  lobId: string;

  @ApiProperty({ example: 'uuid-of-api-category', required: false })
  @IsOptional()
  @IsString()
  apiCategoryId?: string;

  @ApiProperty({ enum: SchemaType, example: SchemaType.REQUEST })
  @IsOptional()
  @IsEnum(SchemaType)
  schemaType: SchemaType;

  @ApiProperty({ example: '1.0.0', description: 'Semantic versioning format' })
 @IsOptional()
  @IsString()
  version: string;

   @ApiProperty({
    type: 'object',
    description: 'Full JSON schema definition for this API',
    example: {
      type: 'object',
      properties: {
        vehicleNumber: { type: 'TN10AB1234' },
        insuredName: { type: 'Arun' },
      },
      required: ['vehicleNumber', 'insuredName'],
    },
    additionalProperties: true, 
  })
  @IsObject()
 @IsOptional()
  @Type(() => Object)
  jsonSchema: Prisma.JsonValue;

  @ApiProperty({
    enum: CompatibilityMode,
    default: CompatibilityMode.BACKWARD,
  })
  @IsOptional()
  @IsEnum(CompatibilityMode)
  compatibilityMode?: CompatibilityMode = CompatibilityMode.BACKWARD;

  @ApiProperty({ example: '2025-01-01T00:00:00.000Z' })
   @IsOptional()
  @IsDateString()
  effectiveFrom: string;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z', required: false })
  @IsOptional()
  @IsDateString()
  effectiveTo?: string;

  @ApiProperty({ example: true, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean ;

}

export class ListSchemaDto extends PaginationDto{
 
  @ApiProperty({  description: 'apiCategoryId', required: false })
  @IsString()
  @IsOptional()
  apiCategoryId?: string;
 
 

}