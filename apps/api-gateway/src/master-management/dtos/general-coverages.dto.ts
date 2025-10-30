import { ApiProperty, PartialType } from "@nestjs/swagger";
import { IsBoolean, IsOptional, IsString, MaxLength, IsEnum } from "class-validator";

export class CreateGeneralCoveragesDto {
  @ApiProperty({ example: 'HDFC Bank Finance', description: 'Name of the addon' })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 'Finance description', description: 'Description of the addon' })
  @IsString()
  description: string;

  @ApiProperty({ example: 'Finance', description: 'Coverage type' })
  @IsString()
  coverageType: string;

  @ApiProperty({ example: true, description: 'Whether this addon is auto applied' })
  @IsBoolean()
  autoApply: boolean;

  @ApiProperty({ example: false, description: 'Whether this addon is mandatory' })
  @IsBoolean()
  mandatory: boolean;

  @ApiProperty({ example: true, description: 'Whether the addon is active', required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateAddonsDto extends PartialType(CreateGeneralCoveragesDto) {}
