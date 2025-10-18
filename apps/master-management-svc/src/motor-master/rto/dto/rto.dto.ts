import { ApiProperty, PartialType } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsBoolean, IsOptional, IsString, IsNotEmpty, IsInt, Min } from "class-validator";

export class CreateRTODto {

  name: string;
  rtoCode: string;
  cityId: string;
  isActive?: boolean = true;
  rtoRegionId: string;
  rtoZoneId: string;
  iplRtoZoneId: string;
}
export class ListRTODTO{
   page?: number;
    limit?: number;
    displayName?: string;
    cityId?: string;
    rtoRegionId?: string;
    isActive?: boolean;
    createdBy?: string;
    updatedBy?: string;
    isDeleted?: boolean;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
}
// Update DTO extends Create DTO
export class UpdateRTODto extends PartialType(CreateRTODto) {}

// Search DTO
export class SearchGeneralRTODto {
  @ApiProperty({
    example: "Chennai",
    description: "Search term for RTO name or code",
    required: false,
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: "city-uuid", description: "City ID", required: false })
  @IsOptional()
  @IsString()
  cityId?: string;

  @ApiProperty({ example: "district-uuid", description: "District ID", required: false })
  @IsOptional()
  @IsString()
  districtId?: string;

  @ApiProperty({ example: "state-uuid", description: "State ID", required: false })
  @IsOptional()
  @IsString()
  stateId?: string;

  @ApiProperty({ example: "region-uuid", description: "Region ID", required: false })
  @IsOptional()
  @IsString()
  rtoRegionId?: string;

  @ApiProperty({ example: "zone-uuid", description: "Zone ID", required: false })
  @IsOptional()
  @IsString()
  rtoZoneId?: string;

  @ApiProperty({ example: true, description: "Whether the RTO is active", required: false })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({ example: 1, description: "Page number", required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ example: 10, description: "Items per page", required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}