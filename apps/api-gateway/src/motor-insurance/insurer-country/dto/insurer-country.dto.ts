import { ApiProperty, PartialType } from "@nestjs/swagger";
import { IsBoolean, IsInt, IsOptional, IsString, MaxLength, Min } from "class-validator";

export class CreateInsurerCountryDto {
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

export class ListInsurerCountryDto {
  @ApiProperty({ example: 1, required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  limit?: number = 10;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({ example: false, required: false })
  @IsOptional()
  @IsBoolean()
  deleted?: boolean;

  @ApiProperty({ example: 'India', required: false })
  @IsOptional()
  @IsString()
  name?: string;
}