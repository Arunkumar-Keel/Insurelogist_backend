import { ApiProperty } from '@nestjs/swagger';
import {  IsBoolean, IsOptional, IsString } from 'class-validator';
import { Transform } from "class-transformer";

export class CreateGeneralBankDto {

  @ApiProperty({ example: 'ABC', description: 'Name of the bank' })
  @IsString()
  name: string;

     @ApiProperty({
    type: 'string',
    format: 'binary',
    description: "Logo file for the bank (optional)",
    required: false,
  })
   @IsOptional()
  logo?: any;

  @ApiProperty({ example: true, description: 'Whether the bank is active', default: true })
    @IsOptional()
     @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean({ message: "Active must be a boolean value" })
  isActive?: boolean;
}

export class UpdateGeneralBankDto {
  @ApiProperty({ example: 'Abc Bank', description: 'Updated name of the bank', required: false })
  @IsOptional()
  @IsString()
  name?: string;

      @ApiProperty({
    type: 'string',
    format: 'binary',
    description: "Logo file for the bank (optional)",
    required: false,
  })
   @IsOptional()
  logo?: any;

  @ApiProperty({ example: true, description: 'Whether active or not', required: false })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  isActive?: boolean;
}

export class bankResponseDto {
  @ApiProperty({ example: "12444j4hh4j4444bh4n43", description: "Database ID" })
  id: string;


  @ApiProperty({ example: "BOB", description: "Name of the Bank" })
  name: string;

  @ApiProperty({
    example: "/upload/master/bank/logo.url",
    description: "bank logo",
    required: false,
  })
  logo?: string;

  @ApiProperty({ example: true, description: "Whether the bank is active", required: false})
  isActive: boolean;

  @ApiProperty({
    example: "2025-10-03T12:00:00Z",
    description: "Creation timestamp",
  })
  createdAt: Date;

  @ApiProperty({
    example: "2025-10-03T12:05:00Z",
    description: "Last updated timestamp",
  })
  updatedAt: Date;
}
