import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsBoolean, IsUUID } from 'class-validator';

export class CreateModelDto {
  @ApiProperty({ example: 'Harrier', description: 'Name of the vehicle model' })
  @IsString()
  name: string;

  @ApiProperty({
    example: 'IPLVC0001',
    description: 'Internal Vehicle Category ID (UUID expected)',
  })
  @IsUUID()
  motorCategoryId: string;

  @ApiProperty({
    example: 'IPLMA0001',
    description: 'Reference to the Make ID this model belongs to (UUID expected)',
  })
  @IsUUID()
  motorMakeId: string;

  @ApiProperty({ example: true, description: 'Whether the model is active', required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateModelDto {
  @ApiProperty({ example: 'Safari', description: 'Updated name of the vehicle model', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({
    example: 'IPLVC0002',
    description: 'Updated vehicle category ID (UUID expected)',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  motorCategoryId?: string;

  @ApiProperty({
    example: 'IPLMA0002',
    description: 'Updated Make ID for this model (UUID expected)',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  motorMakeId?: string;

  @ApiProperty({ example: false, description: 'Updated active status', required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ListModelFilterDto extends PaginationDto {
  @ApiProperty({ description: 'Motor Category ID', required: false })
  @IsString()
  @IsOptional()
  motorCategoryId?: string;

  @ApiProperty({ description: 'Motor Make ID', required: false })
  @IsString()
  @IsOptional()
  motorMakeId?: string;
}