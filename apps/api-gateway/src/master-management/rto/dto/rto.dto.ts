import { ApiProperty } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { IsBoolean, IsInt, IsOptional, IsString, Min } from "class-validator";

export class CreateRTODto {
 
  
   @ApiProperty({ example: "RTO Chennai", description: "Display name of the RTO" })
  @IsString()
  name: string;
   @ApiProperty({ example: "RTO Chennai", description: "Display name of the RTO" })
  @IsString()
  rtoCode: string;
  @ApiProperty({ example: "city-uuid", description: "City ID" })
  @IsString()
  cityId: string;

  @ApiProperty({ example: "district-uuid", description: "District ID" })
  @IsString()
  districtId: string;

  @ApiProperty({ example: "state-uuid", description: "State ID" })
  @IsString()
  stateId: string;

  

  

  
  @ApiProperty({ example: "region-uuid", description: "Region ID" })
  @IsString()
  rtoRegionId: string;

  

  @ApiProperty({ example: "zone-uuid", description: "Zone ID" })
  @IsString()
  rtoZoneId: string;

 

  @ApiProperty({ example: true, description: "Whether the RTO is active", required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean = true;
}

export class UpdateRTODto {
  @ApiProperty({ example: "RTO Chennai Updated", description: "Updated display name", required: false })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiProperty({ example: "city-uuid", description: "Updated city ID", required: false })
  @IsOptional()
  @IsString()
  cityId?: string;

  @ApiProperty({ example: "district-uuid", description: "Updated district ID", required: false })
  @IsOptional()
  @IsString()
  districtId?: string;

  @ApiProperty({ example: "state-uuid", description: "Updated state ID", required: false })
  @IsOptional()
  @IsString()
  stateId?: string;

  

  

  

 

  @ApiProperty({ example: "region-uuid", description: "Updated Region ID", required: false })
  @IsOptional()
  @IsString()
  rtoRegionId?: string;

  

  @ApiProperty({ example: "zone-uuid", description: "Updated Zone ID", required: false })
  @IsOptional()
  @IsString()
  rtoZoneId?: string;

 

  @ApiProperty({ example: false, description: "Update active status", required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class ListRTODto {
  @ApiProperty({ example: 1, description: "Page number", required: false })
  @IsOptional()
  @IsInt()
  page?: number = 1;

  @ApiProperty({ example: 10, description: "Items per page", required: false })
  @IsOptional()
  @IsInt()
  limit?: number = 10;
@ApiProperty({ example: 'createdAt', description: 'Sort by field', required: false })
  @IsOptional()
  @IsString()
  sortBy?: string = "createdAt";

  @ApiProperty({ example: 'desc', description: 'Sort order', required: false })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';

  @ApiProperty({ example: 'search text', description: 'Search term', required: false })
  @IsOptional()
  @IsString()
  searchTerm?: string;
  @ApiProperty({ example: true, description: 'Filter by active status', required: false })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  active?: boolean;
 
}

export class SearchGeneralRTODto {
  @ApiProperty({ example: "RTO Chennai", description: "Search term for RTO" })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: 1, description: "Page number" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, description: "Items per page" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}
