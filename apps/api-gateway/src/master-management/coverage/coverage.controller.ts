import { Controller, Get, Post, Body, Param, Delete, Put, Query } from '@nestjs/common';
import { CoverageService } from './coverage.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralCoveragesDto,ListGeneralCoveragesDto,SearchGeneralCoverageDto,UpdateCoveragedto } from './dto/coverage.dto';
import { CoverageValue } from '../interfaces/coverage.interface';

 @Controller("reference")
export class CoverageController {
  constructor(private readonly coverageService: CoverageService) {}


 
   @Post("general/coverage")
    @ApiOperation({ summary: "Create a new Coverage" })
    @ApiResponse({
      status: 201,
      description: "Coverage created successfully",
      type: BaseResponse<CreateGeneralCoveragesDto>,
    })
    async createGeneralCoverage(
      @Body() dto: CreateGeneralCoveragesDto
    ): Promise<BaseResponse<CoverageValue>> {
      const Coverages = await this.coverageService.createGeneralCoverage(dto);
      return ResponseFactory.created(Coverages, "coverage created successfully");
    }
  
  
    // List all Coverages (without pagination)
    @Get("general/coverage")
    @ApiOperation({ summary: "List all  Coverages" })
    @ApiResponse({
      status: 200,
      description: "Coverages List Retrieved Successfully",
      type: BaseResponse<CoverageValue[]>,
    })
    async listCoveragesAll(): Promise<BaseResponse<CoverageValue[]>> {
      const list = await this.coverageService.listCoverageAll();
      return ResponseFactory.success(list, "Coverages list retrieved successfully");
    }
  
    // Get CoveragesList by ID
    @Get("general/coverage/:id")
    @ApiOperation({ summary: "Get a  Coverage by ID" })
    @ApiResponse({
      status: 200,
      description: "Get Coverage retrieved successfully",
      type: BaseResponse<CoverageValue>,
    })
    async getGeneralCoverage(
      @Param("id") id: string
    ): Promise<BaseResponse<CoverageValue>> {
      const Coverages = await this.coverageService.getGeneralCoverage(id);
      return ResponseFactory.success(Coverages, "Coverage retrieved successfully");
    }
  
    // List Coverages with pagination
    @Get("general/coverage")
    @ApiOperation({ summary: "Coverages List with pagination" })
    @ApiResponse({
      status: 200,
      description: "Coverages List retrieved successfully",
      type: BaseResponse<{ items: CoverageValue[]; total: number }>,
    })
  
    async listGeneralCoverage(
     @Query() query: ListGeneralCoveragesDto): Promise<BaseResponse<any>> {
     const { page = 1, limit = 10 } = query;
         const { items, total, currentPage, totalPages } = await this.coverageService.listGeneralCoverage({ page, limit });
     
         return ResponseFactory.success(
           { items, total, page: currentPage, limit, totalPages },
           "Coverages list retrieved successfully"
         );
       
    }
  
    // Update Coverages
    @Put("general/coverage/:id")
    @ApiOperation({ summary: "Update a Coverages by ID" })
    @ApiResponse({
      status: 200,
      description: "Coverages updated successfully",
      type: BaseResponse<CoverageValue>,
    })
    async updateGeneralCoverage(
      @Param("id") id: string,
      @Body() dto: UpdateCoveragedto
    ): Promise<BaseResponse<CoverageValue>> {
      const updated = await this.coverageService.updateGeneralCoverage({ ...dto, id });
      return ResponseFactory.success(updated, "Coverages updated successfully");
    }
  
    // Delete Coverages
    @Delete("general/coverage/:id")
    @ApiOperation({ summary: "Delete a Coverages by ID" })
    @ApiResponse({
      status: 200,
      description: "Coverages deleted successfully",
      type: BaseResponse<null>,
    })
    async deleteGeneralCoverage(
      @Param("id") id: string
    ): Promise<BaseResponse<null>> {
      await this.coverageService.deleteGeneralCoverage(id);
      return ResponseFactory.success(null, "Coverages deleted successfully");
    }
    // Coverages Search
    @Post("motor/coverage-search")
    @ApiOperation({ summary: "Create a Coverage Search" })
    @ApiResponse({
      status: 201,
      description: "Coverages retrieved successfully",
      type: BaseResponse<CoverageValue>,
    })
    async coverageSearch(
      @Body() searchDto: SearchGeneralCoverageDto,
    ): Promise<BaseResponse<{ items: SearchGeneralCoverageDto[]; total: number }>> {
  
      const result = await this.coverageService.coverageSearch(searchDto);
      return ResponseFactory.success(result, 'Search results retrieved successfully');
    }
  
 }
 