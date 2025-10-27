import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { GeneralFinancerListMasterService } from './general-financer-list-master.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { GeneralFinancerList } from './interface/general-financer-list-master.interface';
import { CreateGeneralFinancerListDto, ListGeneralFinancerListDto, SearchGeneralFinancerListDto, UpdateGeneralFinancerListDto } from './dto/general-financer-list-master.dto';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

@Controller("reference")
export class GeneralFinancerListMasterController {
  constructor(private readonly generalFinancerListMasterService: GeneralFinancerListMasterService) { }


  // Create General Financer
  @Post("general/financer-list-master")
  @ApiOperation({ summary: "Create a  General Financer List Master" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.GENERALFINANCERLISTMASTER.CREATE_SUCCESS,
    type: BaseResponse<GeneralFinancerList>,
  })
  async CreateGeneralFinancerListMaster(
    @Body() dto: CreateGeneralFinancerListDto
  ): Promise<BaseResponse<GeneralFinancerList>> {
    const financer = await this.generalFinancerListMasterService.CreateGeneralFinancerListMaster(dto);
    return ResponseFactory.created(financer, ResponseMessages.GENERALFINANCERLISTMASTER.CREATE_SUCCESS);
  }



  // Get Financer List Master by ID
  @Get("general/financer-list-master/:id")
  @ApiOperation({ summary: "Get a General Financer List Master by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERALFINANCERLISTMASTER.FETCH_SUCCESS,
    type: BaseResponse<GeneralFinancerList>,
  })
  async GetGeneralFinancerListMaster(
    @Param("id") id: string
  ): Promise<BaseResponse<GeneralFinancerList>> {
    const keyValue = await this.generalFinancerListMasterService.GetGeneralFinancerListMaster(id);
    return ResponseFactory.success(keyValue, ResponseMessages.GENERALFINANCERLISTMASTER.FETCH_SUCCESS);
  }

  // List General Financer List Master with pagination
  @Get("general/financer-list-master")
  @ApiOperation({ summary: "General Financer List Master with pagination" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERALFINANCERLISTMASTER.FETCH_SUCCESS,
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
      ResponseMessages.GENERALFINANCERLISTMASTER.FETCH_SUCCESS
    );
  }


  // Update General Financer List Master
  @Put("general/financer-list-master/:id")
  @ApiOperation({ summary: "Update a Financer List Master by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERALFINANCERLISTMASTER.UPDATE_SUCCESS,
    type: BaseResponse<GeneralFinancerList>,
  })
  async updateGeneralFinancerListMaster(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralFinancerListDto
  ): Promise<BaseResponse<GeneralFinancerList>> {
    const updated = await this.generalFinancerListMasterService.updateGeneralFinancerListMaster({ ...dto, id });
    return ResponseFactory.success(updated, ResponseMessages.GENERALFINANCERLISTMASTER.UPDATE_SUCCESS);
  }

  // Delete General  Finacer List Master
  @Post("general/financer-list-master-delete")
  @ApiOperation({ summary: "Delete a Financer List Master by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERALFINANCERLISTMASTER.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteGeneralFinancerListMaster(
     @Body() dto: DeleteDto
  ): Promise<BaseResponse<null>> {
    await this.generalFinancerListMasterService.deleteGeneralFinancerListMaster(dto);
    return ResponseFactory.success(null, ResponseMessages.GENERALFINANCERLISTMASTER.DELETE_SUCCESS);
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
