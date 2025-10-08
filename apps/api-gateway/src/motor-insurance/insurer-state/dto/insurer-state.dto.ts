import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsInt, IsOptional, IsString, Min } from "class-validator";

// Create DTO
export class CreateInsurerStateDto {
  @ApiProperty({ example: "IPLCTR001" })
  @IsString()
  iplInsurerId: string;
  @ApiProperty({
    example: 'uuid-here',
    description: 'Country UUID this state belongs to',
  })
  @IsString()
  countryId: string;

  @ApiProperty({
    example: 'STATE001',
    description: 'IPL State ID',
  })
  @IsString()
  iplStateId: string;

  @ApiProperty({
    example: 'INS_ST_001',
    description: 'Insurer State ID',
  })
  @IsString()
  insurerStateId: string;

  @ApiProperty({
    example: 'INS_CN_001',
    description: 'Insurer Country ID',
  })
  @IsString()
  insurerCountryId: string;

  @ApiProperty({
    example: 'Maharashtra',
    description: 'Name of the state',
  })
  @IsString()
  name: string;

  @ApiProperty({
    example: 'MH',
    description: 'State code',
  })
  @IsString()
  code: string;

  @ApiProperty({
    example: true,
    description: 'Whether the state is active',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;



}

// Update DTO
export class UpdateInsurerStateDto extends PartialType(CreateInsurerStateDto) {
  @ApiProperty({
    example: 'user456',
    description: 'User who updated the record',
    required: false,
  })
  @IsOptional()
  @IsString()
  updatedBy?: string;
}

// Pagination DTO 
export class PaginationDto {
  @ApiProperty({
    example: 1,
    description: 'Page number',
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({
    example: 10,
    description: 'Number of items per page',
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}