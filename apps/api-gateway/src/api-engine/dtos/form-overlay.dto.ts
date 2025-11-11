import {
  IsString,
  IsUUID,
  IsBoolean,
  IsOptional,
  IsObject,
  IsEnum,
  IsNotEmpty,
  Min,
  IsInt,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';

// Enum
export enum OverlayType {
  ADD = 'add',
  OVERRIDE = 'override',
  REMOVE = 'remove',
}

// Create DTO
export class CreateFormOverlayDto {
  @ApiProperty({ description: 'Blueprint ID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsString()
  @IsUUID()
  @IsNotEmpty()
  blueprintId: string;

  @ApiProperty({ description: 'Insurer Registry ID', example: '123e4567-e89b-12d3-a456-426614174001' })
  @IsString()
  @IsUUID()
  @IsNotEmpty()
  iRegistryId: string;

  @ApiProperty({ description: 'Overlay schema (JSON Schema delta/patch)', example: { properties: { field1: { type: 'string' } } } })
  @IsObject()
  @IsNotEmpty()
  overlaySchema: Record<string, any>;

  @ApiPropertyOptional({ description: 'Overlay UI schema delta', example: { 'ui:widget': 'textarea' } })
  @IsObject()
  @IsOptional()
  overlayUiSchema?: Record<string, any>;

  @ApiProperty({ description: 'API version', example: '1.0.0' })
  @IsString()
  @IsNotEmpty()
  apiVersion: string;

  @ApiPropertyOptional({ description: 'Type of overlay operation', enum: OverlayType })
  @IsEnum(OverlayType)
  @IsOptional()
  overlayType?: OverlayType;

  @ApiPropertyOptional({ description: 'Active status', default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

// Update DTO
export class UpdateFormOverlayDto {
  @ApiPropertyOptional({ description: 'Overlay schema', example: { properties: { field2: { type: 'number' } } } })
  @IsObject()
  @IsOptional()
  overlaySchema?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Overlay UI schema delta' })
  @IsObject()
  @IsOptional()
  overlayUiSchema?: Record<string, any>;

  @ApiPropertyOptional({ description: 'API version' })
  @IsString()
  @IsOptional()
  apiVersion?: string;

  @ApiPropertyOptional({ description: 'Type of overlay operation', enum: OverlayType })
  @IsEnum(OverlayType)
  @IsOptional()
  overlayType?: OverlayType;

  @ApiPropertyOptional({ description: 'Active status' })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}


export class DeleteFormOverlayDto {
  @ApiProperty({ description: 'Array of Form Overlay IDs to delete', example: ['uuid1', 'uuid2'] })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsNotEmpty()
  ids: string[];

  @ApiPropertyOptional({ description: 'User ID who is deleting the records' })
  @IsString()
  @IsUUID()
  @IsOptional()
  deletedBy?: string;
}

export class FormOverlayListDto extends PaginationDto {

  @ApiPropertyOptional({ description: 'Filter by Blueprint ID' })
  @IsString()
  @IsUUID()
  @IsOptional()
  blueprintId?: string;

  @ApiPropertyOptional({ description: 'Filter by Insurer Registry ID' })
  @IsString()
  @IsUUID()
  @IsOptional()
  iRegistryId?: string;

  @ApiPropertyOptional({ description: 'Filter by API version' })
  @IsString()
  @IsOptional()
  apiVersion?: string;

  @ApiPropertyOptional({ description: 'Filter by overlay type', enum: OverlayType })
  @IsEnum(OverlayType)
  @IsOptional()
  overlayType?: OverlayType;
}