import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateGeneralBankDto {

  @ApiProperty({ example: 'ABC', description: 'Name of the bank' })
  @IsString()
  name: string;

  @ApiProperty({ example: true, description: 'Whether the bank is active', default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateGeneralBankDto {
  @ApiProperty({ example: 'Abc Bank', description: 'Updated name of the bank', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: true, description: 'Whether active or not', required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
