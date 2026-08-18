import { Body, Controller, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { InsurerAddonService } from './insurer-addon.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import {
  CreateInsurerAddonsDto,
  DeleteInsurerAddonDto,
  ListInsurerAddonsDto,
  UpdateInsurerAddonsDto,
} from './dto/insurer-addon.dto';
import { InsurerAddonsValue } from './interface/insurer-addon.interface';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller('reference')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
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
    @Req() req: ExpressRequest,
    
  ): Promise<BaseResponse<InsurerAddonsValue>> {
    const meta = extractMeta(req);
    const addon = await this.insurerAddonService.createInsurerAddon(dto,meta) as any;
    if (addon?.addon?.config && typeof addon.addon.config === 'string') {
      try { addon.addon.config = JSON.parse(addon.addon.config); } catch (_) {}
    }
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
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<InsurerAddonsValue>> {
    const meta = extractMeta(req);
    const updated = await this.insurerAddonService.updateInsurerAddons({
      ...dto,
      id,
    },meta) as any;
    if (updated?.addon?.config && typeof updated.addon.config === 'string') {
      try { updated.addon.config = JSON.parse(updated.addon.config); } catch (_) {}
    }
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
   @Req() req: ExpressRequest

  ): Promise<BaseResponse<InsurerAddonsValue>> {
     const meta = extractMeta(req);
    const addon = await this.insurerAddonService.getInsurerAddons(id, meta) as any;
    if (addon?.addon?.config && typeof addon.addon.config === 'string') {
      try { addon.addon.config = JSON.parse(addon.addon.config); } catch (_) {}
    }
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
    page ,
    limit ,
    sortBy,
    sortOrder,
    dropdown = false,
    ...filters
  } = query;

  const result = await this.insurerAddonService.listInsurerAddons({
    page: Number(page),
    limit: Number(limit),
    sortBy,
    sortOrder,
    dropdown,
    ...filters, 
  });

  const { items, total, currentPage, totalPages } = result;

  const parsedItems = (items || []).map((item: any) => {
    if (item?.config && typeof item.config === 'string') {
      try { item.config = JSON.parse(item.config); } catch (_) {}
    }
    return item;
  });

  return ResponseFactory.success(
    { items: parsedItems, total, page: currentPage, limit, totalPages },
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
     @Req() req: ExpressRequest

  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.insurerAddonService.deleteInsurerAddons(dto,meta);
    return ResponseFactory.success(null, 'Deleted successfully');
  }
}
