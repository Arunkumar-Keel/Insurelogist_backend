import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsOptional, IsString, IsNotEmpty, IsInt, Min } from "class-validator";

export class CreateGeneralDistrictDto {
  @ApiProperty({
    example: '4e1fa1b1-2c79-42db-98a2-20eb0ac1694b',
    description: 'State UUID (Foreign key to GeneralDistrict)',
  })
  @IsString()
  @IsNotEmpty()
  stateId: string;
   @ApiProperty({
    example: 'IPLCI002',
    description: 'State ID',
  })
  @IsString()
  @IsNotEmpty()
  iplStateId:string;
  @ApiProperty({ example: 'Chennai', description: 'District name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  
  @ApiProperty({
    example: 'Chennai',
    description: 'Display name of the District',
  })
  @IsString()
  @IsNotEmpty()
  displayName: string;

  @ApiProperty({
    example: true,
    description: 'Is District active?',
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({
    example: 'system-admin',
    description: 'User who created this record',
    required: false,
  })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

export class UpdateGeneralDistrictDto extends PartialType(CreateGeneralDistrictDto) {}

export class SearchGeneralDistrictDto {
  @ApiProperty({ example: 'Ins', description: 'Search term for District name' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: 1, description: 'Page number' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, description: 'Items per page' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}
