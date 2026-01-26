import { Controller, Get, Post, Body, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { StateService } from './state.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralStateDto, ListGeneralStateDto, SearchGeneralStateDto, UpdateGeneralStateDto } from './dto/state.dto';
import { StateValue } from './interface/general-state.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller("reference")

export class StateController {
  constructor(private readonly stateService: StateService) { }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/state")
  @ApiOperation({ summary: "Create a new State" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.GENERAL_STATE.CREATE_SUCCESS,
    type: BaseResponse<CreateGeneralStateDto>,
  })
  async createGeneralState(
    @Body() dto: CreateGeneralStateDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<StateValue>> {
    const meta = extractMeta(req);
    const country = await this.stateService.createGeneralState(dto, meta);
    return ResponseFactory.created(country, ResponseMessages.GENERAL_STATE.CREATE_SUCCESS);
  }

  
  @Get("general/state/:id")
  @ApiOperation({ summary: "Get a  State by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_STATE.FETCH_SUCCESS,
    type: BaseResponse<StateValue>,
  })
  async getState(
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<StateValue>> {
    const meta = extractMeta(req);
    const keyValue = await this.stateService.getState(id, meta);
    return ResponseFactory.success(keyValue, ResponseMessages.GENERAL_STATE.FETCH_SUCCESS);
  }

  // List State with pagination


  @Get("general/state")
  @ApiOperation({ summary: "List States with filters, pagination, and sorting" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_STATE.FETCH_SUCCESS,
    type: BaseResponse<{ items: any[]; total: number; page: number; limit: number; totalPages: number }>,
  })
  async listState(@Query() query: ListGeneralStateDto): Promise<BaseResponse<any>> {
    const { page, limit, searchTerm, sortBy = "createdAt", sortOrder = "desc", dropdown = false, isActive, countryId } = query;
    const filters: Record<string, any> = {};
    if (isActive !== undefined) filters.isActive = isActive;
    if (countryId) filters.countryId = countryId;
    const { items, total, currentPage, totalPages, limit: usedLimit } = await this.stateService.listState(
      {
        page: Number(page),
        limit: Number(limit),
        searchTerm,
        ...filters,
      },
      sortBy,
      sortOrder,
      dropdown
    );
    return ResponseFactory.success(
      {
        items,
        total,
        page: currentPage,
        limit: usedLimit ?? Number(limit),
        totalPages,
      },
      ResponseMessages.GENERAL_STATE.FETCH_SUCCESS
    );
  }




  // Update State
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Put("general/state/:id")
  @ApiOperation({ summary: "Update a State by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_STATE.UPDATE_SUCCESS,
    type: BaseResponse<StateValue>,
  })
  async updateState(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralStateDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<StateValue>> {
    const meta = extractMeta(req);
    const updated = await this.stateService.updateState(id, dto, meta);
    return ResponseFactory.success(updated, ResponseMessages.GENERAL_STATE.UPDATE_SUCCESS);
  }

  // Delete State
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/state-delete")
  @ApiOperation({ summary: "Delete a State by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_STATE.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteState(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.stateService.deleteState(dto, meta);
    return ResponseFactory.success(null, ResponseMessages.GENERAL_STATE.DELETE_SUCCESS);
  }

  @Post("general/state-search")
  @ApiOperation({ summary: "Create a state Search" })
  @ApiResponse({
    status: 201,
    description: "state retrieved successfully",
    type: BaseResponse<StateValue>,
  })
  async stateSearch(
    @Body() searchDto: SearchGeneralStateDto,
  ): Promise<BaseResponse<{ items: SearchGeneralStateDto[]; total: number }>> {

    const result = await this.stateService.stateSearch(searchDto);
    return ResponseFactory.success(result, 'Search results retrieved successfully');
  }
}
