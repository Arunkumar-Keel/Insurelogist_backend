import { ApiProperty } from '@nestjs/swagger/dist';
import { IsString, IsNotEmpty, IsObject, IsOptional } from 'class-validator';

export class CreateWorkflowDto {
  @ApiProperty({ description: 'Insurer ID' })
  @IsString()
  @IsNotEmpty()
  insurerId: string;  

@ApiProperty({ description: 'Product ID' })
  @IsString()
  @IsNotEmpty()
  productType: string;  

  @ApiProperty({ description: 'Work Flow Code' })
  @IsString()
  @IsNotEmpty()
  workFlowCode: string;  

  @ApiProperty({description: 'work Flow Data'})
  @IsObject()
  @IsNotEmpty()
  data: Record<string, any>;  
}