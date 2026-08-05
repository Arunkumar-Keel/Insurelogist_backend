import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsBoolean } from 'class-validator';

export class CreateApiRegistryDto {
  @ApiProperty({ example: '2d9167cd-fa52-48b1-b90c-4bfad41adb93' })
  @IsString()
  iRegistryId: string;

  @ApiProperty({ example: 'Customer API' })
  @IsString()
  name: string;
  @ApiProperty({ example: 'CA' })
  @IsString()
  code: string;

  @ApiProperty({ example: 'API description', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'PRODUCT001'})
  @IsString()
  gProductId: string;

  @ApiProperty({ example: 'PRODUCT001', required: false })
  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @ApiProperty({ example: '37f382d3-616c-4e37-a050-693fdc49508f', required: false })
  @IsOptional()
  @IsString()
  variantId?: string;

  @ApiProperty({ example: 'active-001', required: false })
  @IsString()
  apiStatusId: string;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}


export class UpdateApiRegistryDto {
  @ApiProperty({ example: '2d9167cd-fa52-48b1-b90c-4bfad41adb93', required: false })
  @IsOptional()
  @IsString()
  iRegistryId?: string;

  @ApiProperty({ example: 'Customer API', required: false })
  @IsOptional()
  @IsString()
  name?: string;
  @ApiProperty({ example: 'CA' })
  @IsOptional()
  @IsString()
  code: string;
  @ApiProperty({ example: 'API description', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'PRODUCT001', required: false })
  @IsOptional()
  @IsString()
  gProductId?: string;

   @ApiProperty({ example: 'PRODUCT001', required: false })
  @IsOptional()
  @IsString()
  gSubProductId?: string;

  @ApiProperty({ example: '37f382d3-616c-4e37-a050-693fdc49508f', required: false })
  @IsOptional()
  @IsString()
  variantId?: string;

  @ApiProperty({ example: 'active001', required: false })
  @IsOptional()
  apiStatusId?: string;
  
   @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ListApiRegistryDto extends PaginationDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  iRegistryId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  gProductId?: string;
 @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  gSubProductId?: string;
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  variantId?: string;
  @ApiProperty({  required: false })
  @IsOptional()
  apiStatusId?: string;
}