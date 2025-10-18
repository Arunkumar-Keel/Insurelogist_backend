import { ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateBodyTypeDto {
  @ApiProperty({ example: 'ABC', description: 'Name of the body type' })
  @IsString()
  name: string;

  @ApiProperty({ example: true, description: 'Whether the body style is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateBodyTypeDto {
  @ApiProperty({ example: 'SUV Updated', description: 'Updated name of the body style', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: true, description: 'Whether active or not', required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}


export class DeleteBodyTypeDto {
  @ApiProperty({
    description: 'Array of Motor Body Type IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}