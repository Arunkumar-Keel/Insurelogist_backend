import { ApiProperty } from "@nestjs/swagger";
import { ArrayNotEmpty, IsArray, IsBoolean, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CreateMakeDto {
  @ApiProperty({ example: "TATA", description: "Name of the vehicle make" })
  @IsString({ message: "Name must be a string" })
  name: string;
   @ApiProperty({
    example: "https://logo.url",
    description: "Make logo",
    required: false,
  })
  @IsOptional()
  @IsString({ message: "Logo must be a string" })
  logo?: string;
  @ApiProperty({
    example: true,
    description: "Whether the make is active",
    required: false,
  })
  @IsOptional()
  @IsBoolean({ message: "Active must be a boolean value" })
  isActive?: boolean;
}

export class UpdateMakeDto {
  @ApiProperty({
    example: "Honda",
    description: "Updated name of the vehicle make",
    required: false,
  })
  @IsOptional()
  @IsString({ message: "Name must be a string" })
  name?: string;
   @ApiProperty({
    example: "https://logo.url",
    description: "Make logo",
    required: false,
  })
  @IsOptional()
  @IsString({ message: "Logo must be a string" })
  logo?: string;
  @ApiProperty({
    example: false,
    description: "Updated active status",
    required: false,
  })
  @IsOptional()
  @IsBoolean({ message: "Active must be a boolean value" })
  isActive?: boolean;
}

export class MakeResponseDto {
  @ApiProperty({ example: "123", description: "Database ID" })
  id: string;


  @ApiProperty({ example: "TATA", description: "Name of the vehicle make" })
  name: string;

  // @ApiProperty({
  //   example: "https://logo.url",
  //   description: "Make logo",
  //   required: false,
  // })
  // logo?: string;

  @ApiProperty({ example: true, description: "Whether the make is active" })
  active: boolean;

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


export class DeleteMakeDto {
  @ApiProperty({
    description: 'Array of country IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}