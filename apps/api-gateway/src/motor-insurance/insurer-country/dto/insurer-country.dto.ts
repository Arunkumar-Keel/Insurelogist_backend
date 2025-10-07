import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { IsBoolean, IsInt, IsOptional, IsString, MaxLength, Min } from "class-validator";

export class CreateInsurerCountryDto {
  
  @ApiProperty({ example: "IPLCTR001" })
  @IsString()
  iplInsurerId:string;
  @ApiProperty({ example: "India" })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: "IN" })
  @IsString()
  @MaxLength(10)
  code: string;


  @ApiProperty({ example: "IPLCTR001" })
  @IsString()
  iplCountryId: string;

  @ApiProperty({ example: "INS-CTR-1001", required: false })
  @IsOptional()
  @IsString()
  insurerCountryId?: string;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

 

}

export class UpdateInsurerCountryDto extends PartialType(CreateInsurerCountryDto) {}

export class PaginationDto {
  @ApiPropertyOptional({ example: 1, description: 'Page number for pagination' })
  @IsOptional()
  @IsInt({ message: 'page must be an integer number' })
  @Min(1, { message: 'page must not be less than 1' })
  page?: number;

  @ApiPropertyOptional({ example: 10, description: 'Number of items per page' })
  @IsOptional()
  @IsInt({ message: 'limit must be an integer number' })
  @Min(1, { message: 'limit must not be less than 1' })
  limit?: number;
}
