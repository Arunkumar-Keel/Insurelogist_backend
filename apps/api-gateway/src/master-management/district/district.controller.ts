import { Controller, Get, Post, Body, Param, Delete, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralDistrictDto, ListGeneralDistrictDto, UpdateGeneralDistrictDto,SearchGeneralDistrictDto } from './dto/district.dto';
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
  
  
    // List all District (without pagination)
    @Get("general/district")
    @ApiOperation({ summary: "List all  District" })
    @ApiResponse({
      status: 200,
      description: "District List Retrieved Successfully",
      type: BaseResponse<GeneralDistrict[]>,
    })
    async listDistrictAll(): Promise<BaseResponse<GeneralDistrict[]>> {
      const list = await this.districtService.listDistrictAll();
      return ResponseFactory.success(list, "District list retrieved successfully");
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
    @Query() query: ListGeneralDistrictDto): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10 } = query;
        const { items, total, currentPage, totalPages } = await this.districtService.listDistrict({ page, limit });
    
        return ResponseFactory.success(
          { items, total, page: currentPage, limit, totalPages },
          "District list retrieved successfully");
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
    @Delete("general/district/:id")
    @ApiOperation({ summary: "Delete a District by ID" })
    @ApiResponse({
      status: 200,
      description: "District deleted successfully",
      type: BaseResponse<null>,
    })
    async deleteDistrict(
      @Param("id") id: string
    ): Promise<BaseResponse<null>> {
      await this.districtService.deleteDistrict(id);
      return ResponseFactory.success(null, "District deleted successfully");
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
