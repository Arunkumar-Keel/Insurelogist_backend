import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { InsurerAddonService } from './insurer-addon.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import {
  CreateInsurerAddonsDto,
  DeleteInsurerAddonDto,
  ListInsurerAddonsDto,
  UpdateInsurerAddonsDto,
} from './dto/insurer-addon.dto';
import { InsurerAddonsValue } from './interface/insurer-addon.interface';

@Controller('reference')
export class InsurerAddonController {
  constructor(private readonly insurerAddonService: InsurerAddonService) {}

  @Post('insurer/addons')
  @ApiOperation({ summary: 'Create an Insurer Addon' })
  @ApiResponse({
    status: 201,
    description: 'Insurer Addon created successfully',
    type: BaseResponse<InsurerAddonsValue>,
  })
  async createInsurerAddon(
    @Body() dto: CreateInsurerAddonsDto,
  ): Promise<BaseResponse<InsurerAddonsValue>> {
    const addon = await this.insurerAddonService.createInsurerAddon(dto);
    return ResponseFactory.created(addon, 'Insurer Addon created successfully');
  }

  @Put('insurer/addons/:id')
  @ApiOperation({ summary: 'Update an Insurer Addon by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Addon updated successfully',
    type: BaseResponse<InsurerAddonsValue>,
  })
  async updateInsurerAddon(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerAddonsDto,
  ): Promise<BaseResponse<InsurerAddonsValue>> {
    const updated = await this.insurerAddonService.updateInsurerAddons({
      ...dto,
      id,
    });
    return ResponseFactory.success(updated, 'Insurer Addon updated successfully');
  }

  @Get('insurer/addons/:id')
  @ApiOperation({ summary: 'Get an Insurer Addon by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Addon retrieved successfully',
    type: BaseResponse<InsurerAddonsValue>,
  })
  async getInsurerAddon(
    @Param('id') id: string,
  ): Promise<BaseResponse<InsurerAddonsValue>> {
    const addon = await this.insurerAddonService.getInsurerAddons(id);
    return ResponseFactory.success(addon, 'Insurer Addon retrieved successfully');
  }

  @Get('insurer/addons')
  @ApiOperation({ summary: 'List Insurer Addons with pagination & filters' })
  @ApiResponse({
    status: 200,
    description: 'List of Insurer Addons retrieved successfully',
    type: BaseResponse<{ items: InsurerAddonsValue[]; total: number }>,
  })
  async listInsurerAddons(
    @Query() query: ListInsurerAddonsDto,
  ): Promise<BaseResponse<any>> {
    const {
      page = 1,
      limit = 10,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    const result = await this.insurerAddonService.listInsurerAddons({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });

    const { items, total, currentPage, totalPages, limit: limitNum } = result;

    return ResponseFactory.success(
      { items, total, page: currentPage, limit: limitNum, totalPages },
      'Insurer Addons retrieved successfully',
    );
  }

  @Post('insurer/addons-delete')
  @ApiOperation({ summary: 'Delete Insurer Addons by IDs' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Addons deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteInsurerAddons(
    @Body() dto: DeleteInsurerAddonDto,
  ): Promise<BaseResponse<null>> {
    await this.insurerAddonService.deleteInsurerAddons(dto);
    return ResponseFactory.success(null, 'Deleted successfully');
  }
}
