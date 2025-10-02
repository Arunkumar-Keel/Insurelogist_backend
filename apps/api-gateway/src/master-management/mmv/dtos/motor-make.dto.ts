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
