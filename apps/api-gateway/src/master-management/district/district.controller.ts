import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralDistrictDto, UpdateGeneralDistrictDto,SearchGeneralDistrictDto, ListGeneralDistrictDto, DeleteDistrictDto } from './dto/district.dto';
import { GeneralDistrict } from './interfaces/general-district.interface';
import { DistrictService } from './district.service';

@Controller("reference")
export class DistrictController {
  constructor(private readonly districtService: DistrictService) {}

   @Post("general/district")
    @ApiOperation({ summary: "Create a new District" })
    @ApiResponse({
      status: 201,
      description: "District created successfully",
      type: BaseResponse<CreateGeneralDistrictDto>,
    })
  
  
    async createGeneralDistrict(
      @Body() dto: CreateGeneralDistrictDto
    ): Promise<BaseResponse<GeneralDistrict>> {
      const district = await this.districtService.createGeneralDistrict(dto);
      return ResponseFactory.created(district, "District created successfully");
    }
  
  
   
  
    // Get DistrictList by ID
    @Get("general/district/:id")
    @ApiOperation({ summary: "Get a  District by ID" })
    @ApiResponse({
      status: 200,
      description: "Get District retrieved successfully",
      type: BaseResponse<GeneralDistrict>,
    })
    async getDistrict(
      @Param("id") id: string
    ): Promise<BaseResponse<GeneralDistrict>> {
      const district = await this.districtService.getDistrict(id);
      return ResponseFactory.success(district, "District retrieved successfully");
    }
  
    // List District with pagination
    @Get("general/district")
    @ApiOperation({ summary: "District List with pagination" })
    @ApiResponse({
      status: 200,
      description: "District List retrieved successfully",
      type: BaseResponse<{ items: GeneralDistrict[]; total: number }>,
    })
 async listDistrict(
  @Query() query: ListGeneralDistrictDto
): Promise<BaseResponse<any>> {
  const {
    page ,
    limit ,
    sortBy = "createdAt",
    sortOrder = "desc",
    searchTerm,
    dropdown = false,
    countryId,
    stateId,
  } = query;

  // Call the service to get paginated/filter results
  const { items, total, currentPage, totalPages, limit: usedLimit } =
    await this.districtService.listDistrict(
      {
        page: Number(page),
        limit: Number(limit),
        searchTerm,
        countryId,
        stateId,
      },
      sortBy,
      sortOrder,
      searchTerm,
      dropdown
    );
  // Return standardized response
  return ResponseFactory.success(
    {
      items,
      total,
      page: currentPage,
      limit: usedLimit ?? limit,
      totalPages,
    },
    "District list retrieved successfully"
  );
}


       
      
    // Update District
    @Put("general/district/:id")
    @ApiOperation({ summary: "Update a District by ID" })
    @ApiResponse({
      status: 200,
      description: "District updated successfully",
      type: BaseResponse<GeneralDistrict>,
    })
    async updateDistrict(
      @Param("id") id: string,
      @Body() dto: UpdateGeneralDistrictDto
    ): Promise<BaseResponse<GeneralDistrict>> {
      const updated = await this.districtService.updateDistrict({ ...dto, id });
      return ResponseFactory.success(updated, "District updated successfully");
    }
  
    // Delete District
    @Post("general/district-delete")
    @ApiOperation({ summary: "Delete a District by ID" })
    @ApiResponse({
      status: 200,
      description: "District deleted successfully",
      type: BaseResponse<null>,
    })
    async deleteDistrict(
     @Body() dto: DeleteDistrictDto
    ): Promise<BaseResponse<null>> {
      await this.districtService.deleteDistrict(dto);
      return ResponseFactory.success(null, "Deleted successfully");
    }
  
    @Post("general/district-search")
    @ApiOperation({ summary: "Create a District Search" })
    @ApiResponse({
      status: 201,
      description: "District retrieved successfully",
      type: BaseResponse<GeneralDistrict>,
    })
    async districtSearch(
      @Body() searchDto: SearchGeneralDistrictDto,
    ): Promise<BaseResponse<{ items: SearchGeneralDistrictDto[]; total: number }>> {
  
      const result = await this.districtService.districtSearch(searchDto);
      return ResponseFactory.success(result, 'Search results retrieved successfully');
    }
}
