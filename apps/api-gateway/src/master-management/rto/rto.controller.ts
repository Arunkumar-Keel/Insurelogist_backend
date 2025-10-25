import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { RtoService } from './rto.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { RTOValue } from './interface/general-rto.interface';
import { CreateRTODto, ListRTODto, SearchGeneralRTODto, UpdateRTODto } from './dto/rto.dto';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

@Controller("reference")
export class RtoController {
  constructor(private readonly rtoService: RtoService) { }

  @Post("general/rto")
  @ApiOperation({ summary: "Create a new RTO" })

  @ApiResponse({
    status: 201,
    description: ResponseMessages.MOTOR_RTO.CREATE_SUCCESS,
    type: BaseResponse<RTOValue>,
  })


  async createRTO(
    @Body() dto: CreateRTODto
  ): Promise<BaseResponse<RTOValue>> {
    const rto = await this.rtoService.createRTO(dto);
    return ResponseFactory.created(rto, ResponseMessages.MOTOR_RTO.CREATE_SUCCESS);
  }


  // Get RTO by ID
  @Get("general/rto/:id")
  @ApiOperation({ summary: "Get a  RTO by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.MOTOR_RTO.FETCH_SUCCESS,
    type: BaseResponse<RTOValue>,
  })
  async getRTO(
    @Param("id") id: string
  ): Promise<BaseResponse<RTOValue>> {
    const RTOValue = await this.rtoService.getRTO(id);
    return ResponseFactory.success(RTOValue, ResponseMessages.MOTOR_RTO.FETCH_SUCCESS);
  }

  // List RTO with pagination
  @Get("general/rto")
  @ApiOperation({ summary: "RTO List with pagination" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.MOTOR_RTO.FETCH_SUCCESS,
    type: BaseResponse<{ items: RTOValue[]; total: number }>,
  })

  async listRTO(
    @Query() query: ListRTODto
  ): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    const result = await this.rtoService.listRTO({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });

    const {
      items = [],
      total = 0,
      currentPage = page,
      totalPages = Math.ceil(total / (Number(limit))),
    } = result;

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      ResponseMessages.MOTOR_RTO.FETCH_SUCCESS
    );
  }


  // Update RTO
  @Put("general/rto/:id")
  @ApiOperation({ summary: "Update a RTO by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.MOTOR_RTO.UPDATE_SUCCESS,
    type: BaseResponse<RTOValue>,
  })
  async updateRTO(
    @Param("id") id: string,
    @Body() dto: UpdateRTODto
  ): Promise<BaseResponse<RTOValue>> {
    const updated = await this.rtoService.updateRTO({ ...dto, id });
    return ResponseFactory.success(updated, ResponseMessages.MOTOR_RTO.UPDATE_SUCCESS);
  }

  // Delete RTO
  @Post("general/rto-delete")
  @ApiOperation({ summary: "Delete a RTO by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.MOTOR_RTO.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteRTO(
    @Body() dto: DeleteDto): Promise<BaseResponse<null>> {
    await this.rtoService.deleteRTO(dto);
    return ResponseFactory.success(null, ResponseMessages.MOTOR_RTO.DELETE_SUCCESS);
  }

  @Post("general/rto-search")
  @ApiOperation({ summary: "Create a RTO Search" })
  @ApiResponse({
    status: 201,
    description: "RTO retrieved successfully",
    type: BaseResponse<RTOValue>,
  })
  async RTOSearch(
    @Body() searchDto: SearchGeneralRTODto,
  ): Promise<BaseResponse<{ items: SearchGeneralRTODto[]; total: number }>> {

    const result = await this.rtoService.RTOSearch(searchDto);
    return ResponseFactory.success(result, 'Search results retrieved successfully');
  }


}
