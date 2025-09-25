import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsInt, IsOptional, IsString, Min } from "class-validator";

export class CreateRTODto {
 
  @ApiProperty({ example: "RTO Chennai", description: "Display name of the RTO" })
  @IsString()
  displayName: string;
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

  @ApiProperty({ example: "IPLRTO001", description: "Generated IPL RTO ID", required: false })
  @IsOptional()
  @IsString()
  iplRtoId?: string;

  @ApiProperty({ example: "IPLCI0001", description: "IPL City ID" })
  @IsString()
  iplCityId: string;

  @ApiProperty({ example: "IPLDI0001", description: "IPL District ID" })
  @IsString()
  iplDistrictId: string;

  @ApiProperty({ example: "IPLST0001", description: "IPL State ID" })
  @IsString()
  iplStateId: string;

  @ApiProperty({ example: "region-uuid", description: "Region ID" })
  @IsString()
  rtoRegionId: string;

  @ApiProperty({ example: "IPLREG001", description: "IPL RTO Region ID" })
  @IsString()
  iplRtoRegionId: string;

  @ApiProperty({ example: "zone-uuid", description: "Zone ID" })
  @IsString()
  rtoZoneId: string;

  @ApiProperty({ example: "IPLZON001", description: "IPL RTO Zone ID" })
  @IsString()
  iplRtoZoneId: string;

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

  @ApiProperty({ example: "IPLRTO002", description: "Updated IPL RTO ID", required: false })
  @IsOptional()
  @IsString()
  iplRtoId?: string;

  @ApiProperty({ example: "IPLCI0002", description: "Updated IPL City ID", required: false })
  @IsOptional()
  @IsString()
  iplCityId?: string;

  @ApiProperty({ example: "IPLDI0002", description: "Updated IPL District ID", required: false })
  @IsOptional()
  @IsString()
  iplDistrictId?: string;

  @ApiProperty({ example: "IPLST0002", description: "Updated IPL State ID", required: false })
  @IsOptional()
  @IsString()
  iplStateId?: string;

  @ApiProperty({ example: "region-uuid", description: "Updated Region ID", required: false })
  @IsOptional()
  @IsString()
  rtoRegionId?: string;

  @ApiProperty({ example: "IPLREG002", description: "Updated IPL RTO Region ID", required: false })
  @IsOptional()
  @IsString()
  iplRtoRegionId?: string;

  @ApiProperty({ example: "zone-uuid", description: "Updated Zone ID", required: false })
  @IsOptional()
  @IsString()
  rtoZoneId?: string;

  @ApiProperty({ example: "IPLZON002", description: "Updated IPL RTO Zone ID", required: false })
  @IsOptional()
  @IsString()
  iplRtoZoneId?: string;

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

  @ApiProperty({ example: "RTO Chennai", description: "Filter by display name", required: false })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiProperty({ example: "city-uuid", description: "Filter by city ID", required: false })
  @IsOptional()
  @IsString()
  cityId?: string;

  @ApiProperty({ example: "district-uuid", description: "Filter by district ID", required: false })
  @IsOptional()
  @IsString()
  districtId?: string;

  @ApiProperty({ example: "state-uuid", description: "Filter by state ID", required: false })
  @IsOptional()
  @IsString()
  stateId?: string;

  @ApiProperty({ example: "region-uuid", description: "Filter by region ID", required: false })
  @IsOptional()
  @IsString()
  rtoRegionId?: string;

  @ApiProperty({ example: "zone-uuid", description: "Filter by zone ID", required: false })
  @IsOptional()
  @IsString()
  rtoZoneId?: string;

  @ApiProperty({ example: true, description: "Filter by active status", required: false })
  @IsOptional()
  @IsBoolean()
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
