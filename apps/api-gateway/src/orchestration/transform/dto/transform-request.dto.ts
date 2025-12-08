import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsObject, IsOptional, IsString, ValidateNested } from 'class-validator';

export class MappingDto {

  @ApiProperty({ description: 'Transform function ID', required: false })
  @IsOptional()
  @IsString()
  transformFnId?: string;
  @ApiProperty({ description: 'Transform Category ID', required: false })
  @IsOptional()
  @IsString()
  apiCategoryId?: string;
  @ApiProperty({ description: 'Insurer ID', required: false })
  @IsOptional()
  @IsString()
  iRegistryId: string;
  @ApiProperty({ description: 'data direction ID', required: false })
  @IsOptional()
  @IsString()
  dataDirectionId: string;
  @ApiProperty({ description: 'Response Schema ID', required: false })
  @IsOptional()
  @IsString()
  responseSchemaId: string;
  @ApiProperty({ description: 'Request Schema ID', required: false })
  @IsOptional()
  @IsString()
  requestSchemaId: string;


}
export class TransformRequestDto {
  @ApiProperty({ description: 'Internal input data object' })
  @IsObject()
  internalData: Record<string, any>;

  @ApiProperty({ type: [MappingDto], description: 'Mapping rules array' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MappingDto)
  mappings: MappingDto[];
}


export class TransformResponseDto {
  @ApiProperty({ description: 'Transformed external output data' })
  output: any;
}
