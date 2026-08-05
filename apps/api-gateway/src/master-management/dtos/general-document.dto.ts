import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { PaginationDto } from './pagination.dto';

export enum DocumentTypeEnum {
  brochure = 'brochure',
  policy_wording = 'policy_wording',
  prospectus = 'prospectus',
  claim_form = 'claim_form',
  proposal_form = 'proposal_form',
  other = 'other',
}

export class CreateGeneralDocumentGatewayDto {
  @ApiProperty({ example: '870a52a9-52fb-4660-9de0-d1acd2e7e197', description: 'ID of GeneralEntityType' })
  @IsString()
  entityTypeId: string;

  @ApiProperty({ example: '254b13d8-f019-4134-b8ca-62ee6b81585a', description: 'Target entity ID' })
  @IsString()
  entityId: string;

  @ApiProperty({ enum: DocumentTypeEnum, example: 'brochure', description: 'Document category type' })
  @IsEnum(DocumentTypeEnum)
  documentType: DocumentTypeEnum;

  @ApiProperty({ example: 'Chola Flexi Health Supreme Policy Brochure', description: 'Title of the document' })
  @IsString()
  title: string;

  @ApiPropertyOptional({ example: 'INIHLIP26040V042526', description: 'IRDAI UIN' })
  @IsOptional()
  @IsString()
  uin?: string;

  @ApiPropertyOptional({ example: '2.0/250226', description: 'Document version' })
  @IsOptional()
  @IsString()
  version?: string;

  @ApiPropertyOptional({ example: 'en', description: 'Language code' })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Document file attachment (PDF/Doc/Image)',
  })
  @IsOptional()
  file?: any;

  @ApiPropertyOptional({ example: 'https://storage.com/docs/policy.pdf', description: 'Direct file URL (if not uploading file)' })
  @IsOptional()
  @IsString()
  fileUrl?: string;

  @ApiPropertyOptional({ example: '2026-01-01T00:00:00.000Z', description: 'Effective from date' })
  @IsOptional()
  @IsString()
  effectiveFrom?: string;

  @ApiPropertyOptional({ example: '2027-01-01T00:00:00.000Z', description: 'Effective to date' })
  @IsOptional()
  @IsString()
  effectiveTo?: string;

  @ApiPropertyOptional({ example: 1, description: 'Sorting order', default: 0 })
  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @Transform(({ value }) => (value !== undefined && value !== null && value !== '' ? parseInt(value, 10) : undefined))
  sortOrder?: number;

  @ApiPropertyOptional({ example: true, description: 'Whether active', default: true })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  isActive?: boolean;
}

export class UpdateGeneralDocumentGatewayDto {
  @ApiPropertyOptional({ example: '870a52a9-52fb-4660-9de0-d1acd2e7e197' })
  @IsOptional()
  @IsString()
  entityTypeId?: string;

  @ApiPropertyOptional({ example: '254b13d8-f019-4134-b8ca-62ee6b81585a' })
  @IsOptional()
  @IsString()
  entityId?: string;

  @ApiPropertyOptional({ enum: DocumentTypeEnum, example: 'policy_wording' })
  @IsOptional()
  @IsEnum(DocumentTypeEnum)
  documentType?: DocumentTypeEnum;

  @ApiPropertyOptional({ example: 'Updated Policy Wording Title' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ example: 'INIHLIP26040V042526' })
  @IsOptional()
  @IsString()
  uin?: string;

  @ApiPropertyOptional({ example: '2.1/250226' })
  @IsOptional()
  @IsString()
  version?: string;

  @ApiPropertyOptional({ example: 'en' })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Updated document file attachment',
  })
  @IsOptional()
  file?: any;

  @ApiPropertyOptional({ example: 'https://storage.com/docs/policy_v2.pdf' })
  @IsOptional()
  @IsString()
  fileUrl?: string;

  @ApiPropertyOptional({ example: '2026-01-01T00:00:00.000Z' })
  @IsOptional()
  @IsString()
  effectiveFrom?: string;

  @ApiPropertyOptional({ example: '2027-01-01T00:00:00.000Z' })
  @IsOptional()
  @IsString()
  effectiveTo?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @Transform(({ value }) => (value !== undefined && value !== null && value !== '' ? parseInt(value, 10) : undefined))
  sortOrder?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  isActive?: boolean;
}

export class ListGeneralDocumentsGatewayDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Filter by Entity Type ID' })
  @IsOptional()
  @IsString()
  entityTypeId?: string;

  @ApiPropertyOptional({ description: 'Filter by Target Entity ID' })
  @IsOptional()
  @IsString()
  entityId?: string;

  @ApiPropertyOptional({ enum: DocumentTypeEnum, description: 'Filter by Document Type' })
  @IsOptional()
  @IsEnum(DocumentTypeEnum)
  documentType?: DocumentTypeEnum;

  @ApiPropertyOptional({ description: 'Filter by Title' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ description: 'Filter by UIN' })
  @IsOptional()
  @IsString()
  uin?: string;
}
