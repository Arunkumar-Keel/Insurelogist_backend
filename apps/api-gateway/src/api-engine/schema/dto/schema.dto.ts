import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsDateString,
  IsObject,
} from 'class-validator';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';



export class CreateSchemaDto {
  @ApiProperty({ example: 'motor_quote_request' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'uuid-of-product' })
  @IsString()
  gProductId: string;

   @ApiProperty({ example: 'uuid-of-subproduct' })
  @IsString()
  @IsOptional()
  gSubProductId: string;

  @ApiProperty({ example: 'uuid-of-api-category', required: false })
  @IsOptional()
  @IsString()
  apiCategoryId?: string;

  @ApiProperty({ example: 'uuid-of-schemaTypeId' })
  @IsString()
  schemaTypeId: string;

  @ApiProperty({
    example: '1.0.0',
    description: 'Semantic versioning format (x.y.z)',
  })
  @IsString()
  version: string;

  @ApiProperty({
    type: 'object',
    description: 'Full JSON schema definition for this API',
    example: {
      type: 'object',
      properties: {
        vehicleNumber: { type: 'string' },
        insuredName: { type: 'string' },
      },
      required: ['vehicleNumber', 'insuredName'],
    },
    additionalProperties: true,
  })
  @IsObject()
  jsonSchema: string;

  @ApiProperty({ example: 'backward' })
  @IsOptional()
  @IsString()
  compatibilityModeId?: string;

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
  isActive?: boolean;
}



export class UpdateSchemaDto {
  @ApiProperty({ example: 'motor_quote_request' })
  @IsString()
  @IsOptional()
  name: string;

@ApiProperty({ example: 'uuid-of-product' })
  @IsString()
  @IsOptional()
  gProductId: string;

   @ApiProperty({ example: 'uuid-of-subproduct' })
  @IsString()
  @IsOptional()
  gSubProductId: string;

  @ApiProperty({ example: 'uuid-of-api-category', required: false })
  @IsOptional()
  @IsString()
  apiCategoryId?: string;

  @ApiProperty({ example: "uuid-of-schemaTypeId" })
  @IsOptional()
  schemaTypeId: string;

  @ApiProperty({ example: '1.0.0', description: 'Semantic versioning format' })
  @IsOptional()
  @IsString()
  version: string;

  @IsOptional()
  @IsObject()
  jsonSchema: string

  @ApiProperty({
    example: 'backward'
  })
  @IsOptional()
  @IsString()
  compatibilityModeId?: string;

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
  isActive?: boolean;

}

export class ListSchemaDto extends PaginationDto {

  @ApiProperty({ description: 'apiCategoryId', required: false })
  @IsString()
  @IsOptional()
  apiCategoryId?: string;

  @ApiProperty({ description: 'compatibilityModeId', required: false })
  @IsString()
  @IsOptional()
  compatibilityModeId?: string;
 @ApiProperty({ description: 'schemaType', required: false })
  @IsString()
  @IsOptional()
  schemaTypeId?: string;
// @ApiProperty({ description: 'gProductId', required: false })
//   @IsString()
//   @IsOptional()
//   gProductId?:string
  
}