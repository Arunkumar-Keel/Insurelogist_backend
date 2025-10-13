import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsBoolean, IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength } from "class-validator";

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
   @ApiPropertyOptional({ example: 1, description: "Page number" })
    @IsOptional()
    @Transform(({ value }) => Number(value))
    @IsNumber()
    page?: number=0 ;
  
    @ApiPropertyOptional({ example: 10, description: "Items per page" })
    @IsOptional()
    @Transform(({ value }) => Number(value))
    @IsNumber()
    limit?: number=0 ;
  
    
  
     @ApiPropertyOptional({ example: true, description: 'Filter by active status' })
    @IsOptional()
    @Transform(({ value }) => {
      if (value === 'true' || value === true) return true;
      if (value === 'false' || value === false) return false;
      return undefined;
    })
    @IsBoolean()
    active?: boolean;
    @ApiPropertyOptional({ example: "asc", description: "Sort order" })
    @IsOptional()
    @IsIn(["asc", "desc"])
    sortOrder?: "asc" | "desc";
  
    @ApiPropertyOptional({ example: "search text", description: "Search term" })
    @IsOptional()
    @IsString()
    searchTerm?: string;
  
    @ApiPropertyOptional({ example: "createdAt", description: "Sort by" })
    @IsOptional()
    @IsString()
    sortBy?: string;
  
    @ApiPropertyOptional({ example: false, description: "Dropdown flag" })
    @IsOptional()
    @Transform(({ value }) => value === "true" || value === true)
    @IsBoolean()
    dropdown?: boolean;
}
export class DeleteCountriesDto {
  @ApiProperty({
    description: 'Array of country IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}