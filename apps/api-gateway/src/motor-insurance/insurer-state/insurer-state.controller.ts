import { Controller, Get, Post, Body, Param, Delete, Query, Put } from '@nestjs/common';
import { InsurerStateService } from './insurer-state.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { InsurerStateValue } from './interface/insurer-state.interface';
import { CreateInsurerStateDto, DeleteInsurerStateDto, insurerStateListDto, UpdateInsurerStateDto } from './dto/insurer-state.dto';

@Controller('reference')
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
  ): Promise<BaseResponse<InsurerStateValue>> {
    const state = await this.insurerStateService.CreateInsurerState(dto);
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
  ): Promise<BaseResponse<InsurerStateValue>> {
    const state = await this.insurerStateService.GetInsurerState(id);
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
  ): Promise<BaseResponse<InsurerStateValue>> {
    const updated = await this.insurerStateService.updateInsurerState({ ...dto, id });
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
    @Body() dto: DeleteInsurerStateDto
  ): Promise<BaseResponse<null>> {
    await this.insurerStateService.deleteInsurerState(dto);
    return ResponseFactory.success(null, 'Insurer State deleted successfully');
  }
}