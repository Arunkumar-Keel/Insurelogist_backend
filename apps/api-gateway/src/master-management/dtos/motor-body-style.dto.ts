import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateBodyStyleDto {
  @ApiProperty({ example: 'SUV', description: 'Name of the body style' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'uuid-bodytype-1234', description: 'ID of the related body type' })
  @IsString()
  iplBodyTypeId: string;

  @ApiProperty({ example: true, description: 'Whether the body style is active', default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateBodyStyleDto {
  @ApiProperty({ example: 'SUV Updated', description: 'Updated name of the body style', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example : 'uuid-1234' , description: "update body type", required: true})
  @IsString()
  iplBodyTypeId: string;

  @ApiProperty({ example: 'user123', description: 'Updated by user', required: false })
  @IsOptional()
  @IsString()
  updatedBy?: string;

  @ApiProperty({ example: true, description: 'Whether active or not', required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
