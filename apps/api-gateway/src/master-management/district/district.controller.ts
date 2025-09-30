import { Controller, Get, Post, Body, Param, Delete, Put } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralDistrictDto, ListGeneralDistrictDto, UpdateGeneralDistrictDto,SearchGeneralDistrictDto } from './dto/district.dto';
import { GeneralDistrict } from './interfaces/general-district.interface';
import { DistrictService } from './district.service';

@Controller("reference")
export class DistrictController {
  constructor(private readonly districtService: DistrictService) {}

   @Post("motor/general-district-create")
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
    @Get("motor/district-list-all")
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
    @Get("motor/district/:id")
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
    @Post("motor/district-list")
    @ApiOperation({ summary: "District List with pagination" })
    @ApiResponse({
      status: 200,
      description: "District List retrieved successfully",
      type: BaseResponse<{ items: GeneralDistrict[]; total: number }>,
    })
  
    async listDistrict(
      @Body() dto: ListGeneralDistrictDto
    ): Promise<BaseResponse<{ items: GeneralDistrict[]; total: number }>> {
      const districtList = await this.districtService.listDistrict(dto);
  
      const result = {
        items: districtList,
        total: districtList.length,
      };
  
      return ResponseFactory.success(result, "District list retrieved successfully");
    }
  
    // Update District
    @Put("motor/district-update/:id")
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
    @Delete("motor/delete-district/:id")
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
  
    @Post("motor/district-search")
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
