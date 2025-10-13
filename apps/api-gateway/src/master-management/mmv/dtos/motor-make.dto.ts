import { ApiProperty } from "@nestjs/swagger";
import { IsBoolean, IsOptional, IsString } from "class-validator";

export class CreateMakeDto {
  @ApiProperty({ example: "TATA", description: "Name of the vehicle make" })
  @IsString({ message: "Name must be a string" })
  name: string;

  @ApiProperty({
    example: true,
    description: "Whether the make is active",
    required: false,
  })
  @IsOptional()
  @IsBoolean({ message: "Active must be a boolean value" })
  active?: boolean;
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
    example: false,
    description: "Updated active status",
    required: false,
  })
  @IsOptional()
  @IsBoolean({ message: "Active must be a boolean value" })
  active?: boolean;
}

export class MakeResponseDto {
  @ApiProperty({ example: "123", description: "Database ID" })
  id: string;

  @ApiProperty({ example: "IPLMA1234", description: "IPL Make ID" })
  iplMakeId: string;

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