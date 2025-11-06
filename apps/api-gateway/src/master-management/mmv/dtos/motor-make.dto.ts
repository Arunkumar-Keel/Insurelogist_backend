import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsBoolean, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CreateMakeDto {
  @ApiProperty({ example: "TATA", description: "Name of the vehicle make" })
  @IsString({ message: "Name must be a string" })
  name: string;

    @ApiProperty({
    type: 'string',
    format: 'binary',
    description: "Logo file for the make (optional)",
    required: false,
  })
   @IsOptional()
  logo?: any;

  @ApiProperty({
    example: true,
    description: "Whether the make is active",
    required: false,
  })
  @IsOptional()
   @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean({ message: "Active must be a boolean value" })
  isActive?: boolean;
}

export class UpdateMakeDto {
  @ApiProperty({ example: "Honda", description: "Name of the vehicle make" })
  @IsString({ message: "Name must be a string" })
  @IsOptional()
  name: string;

    @ApiProperty({
    type: 'string',
    format: 'binary',
    description: "Logo file for the make (optional)",
    required: false,
  })
   @IsOptional()
  logo?: any;

  @ApiProperty({
    example: true,
    description: "Whether the make is active",
    required: false,
  })
  @IsOptional()
   @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean({ message: "Active must be a boolean value" })
  isActive?: boolean;
  
}

export class MakeResponseDto {
  @ApiProperty({ example: "123", description: "Database ID" })
  id: string;


  @ApiProperty({ example: "TATA", description: "Name of the vehicle make" })
  name: string;

  @ApiProperty({
    example: "https://logo.url",
    description: "Make logo",
    required: false,
  })
  logo?: string;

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
}


