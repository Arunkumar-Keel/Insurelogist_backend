import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { Transform } from "class-transformer";
import { IsOptional, IsBoolean, IsString, Matches } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger/dist";

export class CreateOrchestrationKeyValueStoreDto {
  @ApiProperty({ example: "2d9167cd-fa52-48b1-b90c-4bfad41adb93", })
  @IsString()
  categoryId: string;

  @ApiProperty({ example: "InsuranceType", })
  @IsString()
  keyName: string;

 @ApiProperty({ example: "IN", })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z0-9_]+$/, {
    message: 'code must contain only uppercase letters (A-Z), numbers (0-9), and underscores (_)',
  })
  code: string;
  @ApiProperty({ example: "b7a8f123-d4e3-4ab8-a0c7-7f8b0a9c12df", })
  @IsOptional()
  @IsString()
  parentKeyId?: string | null;

  @ApiProperty({ example: { label: "Motor Insurance", code: "MOT" }, required: false })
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
  metadata?: string;
  @ApiProperty({ example: true, description: 'Whether the category is active or not', required: false })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

}

export class UpdateOrchestrationKeyValueStoreDto {
  @IsOptional()
  @IsString()
  @ApiProperty({ example: "2d9167cd-fa52-48b1-b90c-4bfad41adb93", required: false })
  categoryId?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ example: "InsuranceType", required: false })
  keyName?: string;

   @ApiProperty({ example: "IN", })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z0-9_]+$/, {
    message: 'code must contain only uppercase letters (A-Z), numbers (0-9), and underscores (_)',
  })
  code: string;
  
  @IsOptional()
  @IsString()
  @ApiProperty({ example: "b7a8f123-d4e3-4ab8-a0c7-7f8b0a9c12df", required: false, nullable: true })
  parentKeyId?: string | null;

  @ApiProperty({
    example: { label: "Motor Insurance", code: "MOT" },
    required: false,
    description: "Optional JSON metadata for this key",
  })

  @ApiProperty({ example: true, required: false })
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
  metadata?: string;

  @ApiProperty({ example: true, description: 'Whether the category is active or not', required: false })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class ListOrchestrationKeyValueStoreDto extends PaginationDto {
  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional({ required: false })
  @IsOptional()

  @IsString()
  parentKeyId?: string;

  @ApiPropertyOptional({ required: false })
  @IsOptional()

  @IsBoolean()
  @Transform(({ value }) => value === "true" || value === true)
  parent?: boolean;
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  storeCode?: string;

}
