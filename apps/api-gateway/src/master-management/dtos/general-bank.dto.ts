import { ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateGeneralBankDto {

  @ApiProperty({ example: 'ABC', description: 'Name of the bank' })
  @IsString()
  name: string;

  @ApiProperty({ example: true, description: 'Whether the bank is active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateGeneralBankDto {
  @ApiProperty({ example: 'Abc Bank', description: 'Updated name of the bank', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: true, description: 'Whether active or not', required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class DeleteBankDto {
  @ApiProperty({
    description: 'Array of Bank  IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}
