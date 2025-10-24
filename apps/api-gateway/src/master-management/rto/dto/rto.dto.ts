import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProperty } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { ArrayNotEmpty, IsArray, IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from "class-validator";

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


  @ApiProperty({ example: "region-uuid", description: "Region ID" })
  @IsString()
  rtoRegionId: string;

  

  @ApiProperty({ example: "zone-uuid", description: "Zone ID" })
  @IsString()
  rtoZoneId: string;

 

  @ApiProperty({ example: true, description: "Whether the RTO is active", required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
   
}

export class UpdateRTODto {
   @ApiProperty({ example: "RTO Chennai", description: "Display name of the RTO" })
   @IsOptional()
   @IsString()
  name: string;
   @ApiProperty({ example: "RTO Chennai", description: "Display name of the RTO" })
   @IsOptional()
   @IsString()
  rtoCode: string;
  @ApiProperty({ example: "city-uuid", description: "Updated city ID", required: false })
  @IsOptional()
  @IsString()
  cityId?: string;

 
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
  isActive?: boolean;
}

export class ListRTODto extends PaginationDto {
  

 
  // Location filters
  @ApiProperty({ description: 'Filter by city ID', required: false })
  @IsOptional()
  @IsString()
  cityId?: string;



  // RTO Region filters
  @ApiProperty({  description: 'Filter by RTO region ID', required: false })
  @IsOptional()
  @IsString()
  rtoRegionId?: string;


  // RTO Zone filters
  @ApiProperty({  description: 'Filter by RTO zone ID', required: false })
  @IsOptional()
  @IsString()
  rtoZoneId?: string;


 

  

 
  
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


export class DeleteFinanacerListMasterDto {
  @ApiProperty({
    description: 'Array of Financer List Master  IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}

export class DeleteRTODto {
  @ApiProperty({
    description: 'Array RTO IDs to delete',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
    type: [String],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  ids: string[];
}