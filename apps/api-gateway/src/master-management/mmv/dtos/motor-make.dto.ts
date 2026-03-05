import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsBoolean, IsNotEmpty, IsOptional, IsString, IsUUID } from "class-validator";

export class CreateMakeDto {
  @ApiProperty({ example: "TATA", description: "Name of the vehicle make" })
  @IsString({ message: "Name must be a string" })
  name: string;

  @ApiProperty({
    type: "string",
    format: "binary",
    description: "Logo file for the make (optional)",
    required: false,
  })
  @IsOptional()
  logo?: any;

  @ApiProperty({
    type: "string",
    description: "Pass the Motor Category ID this make belongs to (optional)",
    required: false,
  })
  @IsOptional()  
  motorCategoryId?: string;

  @ApiProperty({
    example: true,
    description: "Whether the make is active",
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean({ message: "Active must be a boolean value" })
  isActive?: boolean;
}

export class UpdateMakeDto {
  @ApiProperty({ example: "Honda", description: "Name of the vehicle make" })
  @IsString({ message: "Name must be a string" })
  name?: string;

  @ApiProperty({
    type: "string",
    format: "binary",
    description: "Logo file for the make (optional)",
    required: false,
  })
  @IsOptional()
  logo?: any;

  @ApiProperty({
    type: "string",
    description: "Pass the Motor Category ID this make belongs to (optional)",
    required: false,
  })
  @IsOptional()  
  motorCategoryId?: string;

  @ApiProperty({
    example: true,
    description: "Whether the make is active",
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean({ message: "Active must be a boolean value" })
  isActive?: boolean;
}

export class MakeResponseDto {
  @ApiProperty({ example: "123", description: "Database ID" })
  id: string;

  @ApiProperty({ example: "TATA", description: "Name of the vehicle make" })
  name: string;

  @ApiProperty({
    example: "/upload/master/make/logo.url",
    description: "Make logo",
    required: false,
  })
  logo?: string;

  @ApiProperty({
    type: "string",
    description: "Pass the Motor Category ID this make belongs to (optional)",
    required: false,
  })
  motorCategoryId?: string;

  @ApiProperty({ example: true, description: "Whether the make is active" })
  isActive: boolean;

  @ApiProperty({
    example: "2025-10-03T12:00:00Z",
    description: "Creation timestamp",
  })
  createdAt: Date;

  @ApiProperty({
    example: "2025-10-03T12:05:00Z",
    description: "Last updated timestamp",
  })
  updatedAt: Date;

  motorCategory?: {
    id: string;
    keyName: string;
  };
}

export class ListMakeFilterDto extends PaginationDto {
  @ApiProperty({ description: 'Motor Category ID', required: false })
  @IsString()
  @IsOptional()
  motorCategoryId?: string;
}