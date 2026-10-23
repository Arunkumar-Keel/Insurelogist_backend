import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { Transform } from "class-transformer";
import { IsOptional, IsBoolean, IsString, IsObject } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger/dist";
import { DataDirection } from "@app/shared/enums/api-engine-svc.enums";

export class CreateFieldMappingDto {
    @ApiProperty({
        example: "3d4e9b0a-8d71-44a9-9a0c-12f6f3f9087c",
        description: "Reference ID of the field from FieldDictionary",
    })
    @IsOptional()
    @IsString()
    fieldId: string;

    @ApiProperty({
        example: "9b6f26c0-d87b-4f19-a4cb-62e6c9b7b5a1",
        description: "Reference ID of the insurer registry",
    })
    @IsString()
    iRegistryId: string;

    @ApiProperty({
        example: "f5b36c92-83aa-4d09-b36a-f3b5dcdf7aa2",
        description: "Reference ID of the API category (e.g., quote_req, proposal_resp)",
    })
    @IsString()
    apiCategoryId: string;

  @ApiProperty({
    example: {
      sourceType: "INTERNAL",
      generationType: "DIRECT"
    },
    description: "Custom mapping configuration (JSON)",
    required: true,
  })
  @Transform(({ value }) => {
    if (typeof value === "string") {
      try {
        return JSON.parse(value);
      } catch {
        throw new Error("mappingConfig must be valid JSON");
      }
    }
    return value;
  })
  @IsObject() 
  mappingConfig: string;

 @ApiProperty({
    description: 'Data direction',
    example: "request_001"
  })
  @IsString()
  dataDirectionId: DataDirection;
    @ApiProperty({
        example: "proposalRequest.customer.name",
        required: false,
        description: "External field path in dot notation format",
    })
    @IsString()
    externalFieldPath: string;

    @ApiProperty({
        example:"request",
        description: "Specifies the direction of data mapping (request, response, both)",
    })

    @ApiProperty({
        example: "b7e89aaf-812d-4a2f-a64d-d1b2db456bb8",
        required: false,
        description: "Transform function reference ID (e.g., date_fmt, to_upper)",
    })
    @IsOptional()
    @IsString()
    transformFnId?: string;

    @ApiProperty({
        example: "1.0",
        description: "Version number of the mapping configuration",
    })
    @IsString()
    version: string;

    @ApiProperty({
        example: true,
        required: false,
        description: "Indicates if the mapping is active",
    })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;

  @ApiProperty({ example: true })
  @IsOptional()
  @IsBoolean()
  isExternalOnlyField?: boolean;

  @ApiPropertyOptional({ example: "uuid", description: "Sub-Product ID" })
  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @ApiPropertyOptional({ example: "uuid", description: "Plan Variant ID" })
  @IsOptional()
  @IsString()
  iPlanVariantId?: string;
}


export class UpdateFieldMappingDto {
    @ApiPropertyOptional({
        example: "3d4e9b0a-8d71-44a9-9a0c-12f6f3f9087c",
        description: "Reference ID of the field from FieldDictionary",
    })
    @IsOptional()
    @IsString()
    fieldId: string;

    @ApiPropertyOptional({
        example: "9b6f26c0-d87b-4f19-a4cb-62e6c9b7b5a1",
        description: "Reference ID of the insurer registry",
    })
    @IsOptional()
    @IsString()
    iRegistryId: string;

    @ApiPropertyOptional({
        example: "f5b36c92-83aa-4d09-b36a-f3b5dcdf7aa2",
        description: "Reference ID of the API category (e.g., quote_req, proposal_resp)",
    })
    @IsOptional()
    @IsString()
    apiCategoryId: string;

    @ApiPropertyOptional({
        example: {
            mappingRules: {
                source: "customer.name",
                transform: "to_upper",
            },
        },
        required: false,
        description: "Custom mapping configuration (as JSON)",
    })
    @IsOptional()
    @Transform(({ value }) => {
        if (typeof value === "string") {
            try {
                return JSON.parse(value);
            } catch {
                return value;
            }
        }
        return value;
    })
    mappingConfig?: string;

    @ApiPropertyOptional({
        example: "proposalRequest.customer.name",
        required: false,
        description: "External field path in dot notation format",
    })
    @IsOptional()
    @IsString()
    externalFieldPath?: string;

    @ApiPropertyOptional({
        example: "request-001",
        description: "Specifies the direction of data mapping (request, response, both)",
    })
    @IsOptional()
    
    dataDirectionId: string;

    @ApiPropertyOptional({
        example: "b7e89aaf-812d-4a2f-a64d-d1b2db456bb8",
        required: false,
        description: "Transform function reference ID (e.g., date_fmt, to_upper)",
    })
    @IsOptional()
    @IsString()
    transformFnId?: string;

    @ApiPropertyOptional({
        example: "1.0",
        description: "Version number of the mapping configuration",
    })
    @IsOptional()
    @IsString()
    version: string;

    @ApiPropertyOptional({
        example: true,
        required: false,
        description: "Indicates if the mapping is active",
    })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;

 @ApiProperty({ example: true })
  @IsOptional()
  @IsBoolean()
  isExternalOnlyField?: boolean;

  @ApiPropertyOptional({ example: "uuid", description: "Sub-Product ID" })
  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @ApiPropertyOptional({ example: "uuid", description: "Plan Variant ID" })
  @IsOptional()
  @IsString()
  iPlanVariantId?: string;
}


export class ListFieldMappingDto extends PaginationDto{
 
  @ApiProperty({  description: 'fieldId', required: false })
  @IsString()
  @IsOptional()
  fieldId?: string;
 @ApiProperty({  description: 'iRegistryId', required: false })
  @IsString()
  @IsOptional()
  iRegistryId?: string;
 @ApiProperty({  description: 'apiCategoryId', required: false })
  @IsString()
  @IsOptional()
  apiCategoryId?: string;
 @ApiProperty({  description: 'transformFnId', required: false })
  @IsString()
  @IsOptional()
  transformFnId?: string;
 @ApiProperty({  description: 'dataDirectionId', required: false })
  @IsString()
  @IsOptional()
  dataDirectionId?: string;

  @ApiProperty({ description: 'gSubProductId', required: false })
  @IsString()
  @IsOptional()
  gSubProductId?: string;

  @ApiProperty({ description: 'iPlanVariantId', required: false })
  @IsString()
  @IsOptional()
  iPlanVariantId?: string;
}



