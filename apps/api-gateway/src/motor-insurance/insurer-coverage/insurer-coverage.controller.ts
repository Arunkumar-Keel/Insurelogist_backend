import { Controller, Get, Post, Body, Param, Query, Put } from '@nestjs/common';
import { InsurerCoverageService } from './insurer-coverage.service';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { CreateInsurerCoveragesDto, DeleteInsurerCoverageDto, UpdateInsurerCoveragedto } from './dto/insurer-coverage.dto';
import { InsurerCoverageValue } from './interface/insurer-coverage.interface';
import { ListInsurerAddonsDto } from '../insurer-addon/dto/insurer-addon.dto';

@Controller('reference')
export class InsurerCoverageController {
  constructor(private readonly insurerCoverageService: InsurerCoverageService) {}

   @Post("insurer/coverage")
    @ApiOperation({ summary: "Create a new Coverage" })
    @ApiResponse({
      status: 201,
      description: "Coverage created successfully",
      type: BaseResponse<CreateInsurerCoveragesDto>,
    })
    async createInsurerCoverage(
      @Body() dto: CreateInsurerCoveragesDto
    ): Promise<BaseResponse<InsurerCoverageValue>> {
      const Coverages = await this.insurerCoverageService.createInsurerCoverage(dto);
      return ResponseFactory.created(Coverages, "coverage created successfully");
    }
  
  
  
  
    // Get CoveragesList by ID
    @Get("insurer/coverage/:id")
    @ApiOperation({ summary: "Get a  Coverage by ID" })
    @ApiResponse({
      status: 200,
      description: "Get Coverage retrieved successfully",
      type: BaseResponse<InsurerCoverageValue>,
    })
    async getInsurerCoverage(
      @Param("id") id: string
    ): Promise<BaseResponse<InsurerCoverageValue>> {
      const Coverages = await this.insurerCoverageService.getInsurerCoverage(id);
      return ResponseFactory.success(Coverages, "Coverage retrieved successfully");
    }
  
    // List Coverages with pagination
    @Get("insurer/coverage")
    @ApiOperation({ summary: "Coverages List with pagination" })
    @ApiResponse({
      status: 200,
      description: "Coverages List retrieved successfully",
      type: BaseResponse<{ items: InsurerCoverageValue[]; total: number }>,
    })
  
   async listInsurerCoverage(
    @Query() query: ListInsurerAddonsDto
  ): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy ,
      sortOrder ,
      dropdown = false,
      ...filters
    } = query;
  
    const result = await this.insurerCoverageService.listInsurerCoverage({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });
  
    const { items = [], total = 0, currentPage = page, totalPages = Math.ceil(total / limit) } = result;
  
    return ResponseFactory.success(
      {
        items,
        total,
        page: currentPage,
        limit,
        totalPages,
      },
      "Coverages list retrieved successfully"
    );
  }
  
  
  
    // Update Coverages
    @Put("insurer/coverage/:id")
    @ApiOperation({ summary: "Update a Coverages by ID" })
    @ApiResponse({
      status: 200,
      description: "Coverages updated successfully",
      type: BaseResponse<InsurerCoverageValue>,
    })
    async updateInsurerCoverage(
      @Param("id") id: string,
      @Body() dto: UpdateInsurerCoveragedto
    ): Promise<BaseResponse<InsurerCoverageValue>> {
      const updated = await this.insurerCoverageService.updateInsurerCoverage({ ...dto, id });
      return ResponseFactory.success(updated, "Coverages updated successfully");
    }
  
    // Delete Coverages
    @Post("insurer/coverage-delete")
    @ApiOperation({ summary: "Delete a Coverages by ID" })
    @ApiResponse({
      status: 200,
      description: "Coverages deleted successfully",
      type: BaseResponse<null>,
    })
    async deleteInsurerCoverage(
       @Body() dto: DeleteInsurerCoverageDto
    ): Promise<BaseResponse<null>> {
      await this.insurerCoverageService.deleteInsurerCoverage(dto);
      return ResponseFactory.success(null, "Deleted successfully");
    }
    
}
