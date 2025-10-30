import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateBodyStyleDto {
  @ApiProperty({ example: 'SUV', description: 'Name of the body style' })
  @IsString()
  name: string;

  @ApiProperty({ example: '0ec08aa8-4e4a-4db9-b229-100ba2f3f4d6', description: 'ID of the related body type' })
  @IsString()
  motorBodyTypeId: string;

  @ApiProperty({ example: true, description: 'Whether the body style is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateBodyStyleDto {
  @ApiProperty({ example: 'SUV Updated', description: 'Updated name of the body style', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example : 'uuid-1234' , description: "update body type", required: true})
  @IsOptional()
  @IsString()
  motorBodyTypeId: string;

  @ApiProperty({ example: true, description: 'Whether active or not', required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class BodyStyleListDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Body Type ID filter' })
  @IsOptional()
  @IsString()
  bodyTypeId?: string;
}