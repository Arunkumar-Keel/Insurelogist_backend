import { Controller, Get, Post, Body, Param, Query, Put, Req, UseGuards } from '@nestjs/common';
import { InsurerStateService } from './insurer-state.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { InsurerStateValue } from './interface/insurer-state.interface';
import { CreateInsurerStateDto, DeleteInsurerStateDto, insurerStateListDto, UpdateInsurerStateDto } from './dto/insurer-state.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller('reference')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class InsurerStateController {
  constructor(private readonly insurerStateService: InsurerStateService) {}
  
  @Post("insurer/state")
  @ApiOperation({ summary: 'Create an insurer state' })
  @ApiResponse({
    status: 201,
    description: 'Insurer State created successfully',
    type: BaseResponse<InsurerStateValue>,
  })
  async CreateInsurerState(
    @Body() dto: CreateInsurerStateDto,
     @Req() req: ExpressRequest,
    
  ): Promise<BaseResponse<InsurerStateValue>> {
    const meta = extractMeta(req);
    const state = await this.insurerStateService.CreateInsurerState(dto,meta);
    return ResponseFactory.created(state, 'Insurer State created successfully');
  }

  @Get('insurer/state')
  @ApiOperation({ summary: 'List insurer states with pagination' })
  @ApiResponse({
    status: 200,
    description: 'Insurer states retrieved successfully',
    type: BaseResponse<InsurerStateValue[]>,
  })
  async ListInsurerState(@Query() query: insurerStateListDto): Promise<BaseResponse<any>> {
    const { 
      page, 
      limit, 
      searchTerm, 
      sortBy = "createdAt", 
      sortOrder = "desc", 
      dropdown = false, 
      isActive, 
      iCountryId 
    } = query;
    
    const filters: Record<string, any> = {};
    if (isActive !== undefined) filters.isActive = isActive;
    if (iCountryId) filters.iCountryId = iCountryId;

    const { items, total, currentPage, totalPages, limit: usedLimit } = await this.insurerStateService.listInsurerState(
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
      "Insurer states retrieved successfully"
    );
  }
  
  // Get Insurer states by ID
  @Get('insurer/state/:id')
  @ApiOperation({ summary: 'Get an insurer state by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer States retrieved successfully',
    type: BaseResponse<InsurerStateValue>,
  })
  async GetInsurerState(
    @Param('id') id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<InsurerStateValue>> {
      const meta = extractMeta(req);
    const state = await this.insurerStateService.GetInsurerState(id,meta);
    return ResponseFactory.success(state, 'Insurer State retrieved successfully');
  }

  @Put('insurer/state/:id')
  @ApiOperation({ summary: 'Update an insurer state by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer State updated successfully',
    type: BaseResponse<InsurerStateValue>,
  })
  async updateInsurerState(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerStateDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<InsurerStateValue>> {
    const meta = extractMeta(req);
    const updated = await this.insurerStateService.updateInsurerState(id, dto, meta);
    return ResponseFactory.success(updated, 'Insurer State updated successfully');
  }

  @Post('insurer/state-delete')
  @ApiOperation({ summary: 'Delete an insurer state by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer State deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteInsurerState(
    @Body() dto: DeleteInsurerStateDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<null>> {
      const meta = extractMeta(req);
    await this.insurerStateService.deleteInsurerState(dto,meta);
    return ResponseFactory.success(null, 'Insurer State deleted successfully');
  }
}