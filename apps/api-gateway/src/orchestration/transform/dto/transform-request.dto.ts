import { ApiProperty } from '@nestjs/swagger';
import {  IsObject, IsOptional, IsString } from 'class-validator';


export class TransformRequestDto {
  @ApiProperty({ description: 'Internal input data object' })
  @IsObject()
  internalData: Record<string, any>;

  @ApiProperty({ description: 'Mapping rules array' })
   @IsObject()
  mappings: Record<string, any>;
}


export class TransformResponseDto {
  @ApiProperty({ description: 'Transformed external output data' })
  output: any;
}
