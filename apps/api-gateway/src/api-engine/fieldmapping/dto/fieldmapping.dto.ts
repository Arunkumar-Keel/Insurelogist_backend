import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { Transform } from "class-transformer";
import { Prisma } from "@prisma/client-api-engine";
import { IsOptional, IsBoolean, IsString, IsEnum } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger/dist";

export enum DataDirection {
    REQUEST = "request",
    RESPONSE = "response",
    BOTH = "both",
}

export class CreateFieldMappingDto {
    @ApiProperty({
        example: "3d4e9b0a-8d71-44a9-9a0c-12f6f3f9087c",
        description: "Reference ID of the field from FieldDictionary",
    })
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
    mappingConfig?: Prisma.JsonValue;

    @ApiProperty({
        example: "proposalRequest.customer.name",
        required: false,
        description: "External field path in dot notation format",
    })
    @IsOptional()
    @IsString()
    externalFieldPath?: string;

    @ApiProperty({
        example: DataDirection.REQUEST,
        enum: DataDirection,
        description: "Specifies the direction of data mapping (request, response, both)",
    })
    @IsEnum(DataDirection)
    dataDirection: DataDirection;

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
    mappingConfig?: Prisma.JsonValue;

    @ApiPropertyOptional({
        example: "proposalRequest.customer.name",
        required: false,
        description: "External field path in dot notation format",
    })
    @IsOptional()
    @IsString()
    externalFieldPath?: string;

    @ApiPropertyOptional({
        example: DataDirection.REQUEST,
        enum: DataDirection,
        description: "Specifies the direction of data mapping (request, response, both)",
    })
    @IsOptional()
    @IsEnum(DataDirection)
    dataDirection: DataDirection;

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
 

}



