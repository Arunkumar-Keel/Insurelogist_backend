import { ApiProperty, PartialType } from "@nestjs/swagger";
import { IsBoolean, IsOptional, IsString } from "class-validator";

export class CreateInsurerDistrictDto {
  @ApiProperty({
    example: 'STATE001',
    description: 'IPL District ID',
  })
  @IsString()
  iplDistrictId: string;

  @ApiProperty({
    example: 'uuid-here',
    description: 'State UUID this district belongs to',
  })
  @IsString()
  stateId: string;

  @ApiProperty({
    example: 'INS_ST_001',
    description: 'Insurer State ID',
  })
  @IsString()
  insurerStateId: string;

  @ApiProperty({
    example: 'INS_DIST_001',
    description: 'Insurer District ID',
  })
  @IsString()
  insurerDistrictId: string;

  @ApiProperty({
    example: 'Mumbai',
    description: 'Name of the district',
  })
  @IsString()
  name: string;

  @ApiProperty({
    example: true,
    description: 'Whether the district is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

}

export class UpdateInsurerDistrictDto extends PartialType(CreateInsurerDistrictDto) {}

// For pagination and listing
export class PaginationDto {
  @ApiProperty({
    example: 1,
    description: 'Page number',
    required: false,
  })
  @IsOptional()
  page?: number = 1;

  @ApiProperty({
    example: 10,
    description: 'Number of items per page',
    required: false,
  })
  @IsOptional()
  limit?: number = 10;

  @ApiProperty({
    example: 'uuid-here',
    description: 'Filter by state ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  stateId?: string;

  @ApiProperty({
    example: 'INS_ST_001',
    description: 'Filter by insurer state ID',
    required: false,
  })
  @IsOptional()
  @IsString()
  insurerStateId?: string;
}