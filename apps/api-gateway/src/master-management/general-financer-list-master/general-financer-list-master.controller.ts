import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { GeneralFinancerListMasterService } from './general-financer-list-master.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { GeneralFinancerList } from './interface/general-financer-list-master.interface';
import { CreateGeneralFinancerListDto, DeleteFinanacerListMasterDto, ListGeneralFinancerListDto, SearchGeneralFinancerListDto, UpdateGeneralFinancerListDto } from './dto/general-financer-list-master.dto';

@Controller("reference")
export class GeneralFinancerListMasterController {
  constructor(private readonly generalFinancerListMasterService: GeneralFinancerListMasterService) { }


  // Create General Financer
  @Post("general/financer-list-master")
  @ApiOperation({ summary: "Create a  General Financer List Master" })
  @ApiResponse({
    status: 201,
    description: "General Financer List Master created successfully",
    type: BaseResponse<GeneralFinancerList>,
  })
  async CreateGeneralFinancerListMaster(
    @Body() dto: CreateGeneralFinancerListDto
  ): Promise<BaseResponse<GeneralFinancerList>> {
    const financer = await this.generalFinancerListMasterService.CreateGeneralFinancerListMaster(dto);
    return ResponseFactory.created(financer, "General Financer List Master created successfully");
  }



  // Get Financer List Master by ID
  @Get("general/financer-list-master/:id")
  @ApiOperation({ summary: "Get a General Financer List Master by ID" })
  @ApiResponse({
    status: 200,
    description: "General Financer List Master retrieved successfully",
    type: BaseResponse<GeneralFinancerList>,
  })
  async GetGeneralFinancerListMaster(
    @Param("id") id: string
  ): Promise<BaseResponse<GeneralFinancerList>> {
    const keyValue = await this.generalFinancerListMasterService.GetGeneralFinancerListMaster(id);
    return ResponseFactory.success(keyValue, "General Financer List Master successfully");
  }

  // List General Financer List Master with pagination
  @Get("general/financer-list-master")
  @ApiOperation({ summary: "General Financer List Master with pagination" })
  @ApiResponse({
    status: 200,
    description: "General Financer List Master retrieved successfully",
    type: BaseResponse<{ items: GeneralFinancerList[]; total: number }>,
  })

  async listGeneralFinancerListMaster(
    @Query() query: ListGeneralFinancerListDto): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;
    const result = await this.generalFinancerListMasterService.listGeneralFinancerListMaster({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });
    const { items = [], total = 0, currentPage = page, totalPages = Math.ceil(total / limit) } = result;

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      "General Financer List Master retrieved successfully"
    );
  }


  // Update General Financer List Master
  @Put("general/financer-list-master/:id")
  @ApiOperation({ summary: "Update a Financer List Master by ID" })
  @ApiResponse({
    status: 200,
    description: "Financer List Master updated successfully",
    type: BaseResponse<GeneralFinancerList>,
  })
  async updateGeneralFinancerListMaster(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralFinancerListDto
  ): Promise<BaseResponse<GeneralFinancerList>> {
    const updated = await this.generalFinancerListMasterService.updateGeneralFinancerListMaster({ ...dto, id });
    return ResponseFactory.success(updated, "Financer List Master  updated successfully");
  }

  // Delete General  Finacer List Master
  @Post("general/financer-list-master-delete")
  @ApiOperation({ summary: "Delete a Financer List Master by ID" })
  @ApiResponse({
    status: 200,
    description: "General Financer List Master  deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteGeneralFinancerListMaster(
     @Body() dto: DeleteFinanacerListMasterDto
  ): Promise<BaseResponse<null>> {
    await this.generalFinancerListMasterService.deleteGeneralFinancerListMaster(dto);
    return ResponseFactory.success(null, "General Financer List Master deleted successfully");
  }
  // Financer List Master Search
  @Post("general/financer-list-master-search")
  @ApiOperation({ summary: "Create a General Financer List Master Search" })
  @ApiResponse({
    status: 201,
    description: "General Financer List Master Search retrieved successfully",
    type: BaseResponse<GeneralFinancerList>,
  })
  async GeneralFinancerListMasterSearch(
    @Body() searchDto: SearchGeneralFinancerListDto,
  ): Promise<BaseResponse<{ items: SearchGeneralFinancerListDto[]; total: number }>> {

    const result = await this.generalFinancerListMasterService.GeneralFinancerListMasterSearch(searchDto);
    return ResponseFactory.success(result, 'General Financer List Master results retrieved successfully');
  }

}
