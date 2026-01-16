import { Controller, Get, Post, Body, Param, Query, Put, UseGuards, Req } from '@nestjs/common';
import { InsurerVariantService } from './insurer-vehicle-variant.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { IInsurerVariantInterface } from '../interfaces/insurer-vehicle-variant.interface';
import { 
  CreateInsurerVariantDto, 
  UpdateInsurerVariantDto, 
  InsurerVariantFilterDto, 
  BulkDeleteInsurerVariantDto 
} from '../dtos/insurer-vehicle-variant.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';
@Controller('reference')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class InsurerVariantController {
  constructor(private readonly insurerVariantService: InsurerVariantService) {}
  
  @Post("insurer/variant")
  @ApiOperation({ summary: 'Create an insurer variant' })
  @ApiResponse({
    status: 201,
    description: 'Insurer Variant created successfully',
    type: BaseResponse<IInsurerVariantInterface>,
  })
  async createInsurerVariant(
    @Body() dto: CreateInsurerVariantDto,
        @Req() req: ExpressRequest,
  ): Promise<BaseResponse<IInsurerVariantInterface>> {
        const meta = extractMeta(req);
    
    const variant = await this.insurerVariantService.createInsurerVariant(dto,meta);
    return ResponseFactory.created(variant, 'Insurer Variant created successfully');
  }

  @Get('insurer/variant')
  @ApiOperation({ summary: 'List insurer variants with pagination' })
  @ApiResponse({
    status: 200,
    description: 'Insurer variants retrieved successfully',
    type: BaseResponse<IInsurerVariantInterface[]>,
  })
  async listInsurerVariant(@Query() query: InsurerVariantFilterDto): Promise<BaseResponse<any>> {
    const { 
      page, 
      limit, 
      searchTerm, 
      sortBy = "createdAt", 
      sortOrder = "desc", 
      dropdown = false,
      gInsurerId,
      mVariantId,
      iModelId,
      iFuelTypeId,
      iBodyTypeId,
      iBodyStyleId,
      code,
      name,
      isActive,
      launchYear,
      includeDeleted
    } = query;
    
    const filters: Record<string, any> = {};
    if (isActive !== undefined) filters.isActive = isActive;
    if (gInsurerId) filters.gInsurerId = gInsurerId;
    if (mVariantId) filters.mVariantId = mVariantId;
    if (iModelId) filters.iModelId = iModelId;
    if (iFuelTypeId) filters.iFuelTypeId = iFuelTypeId;
    if (iBodyTypeId) filters.iBodyTypeId = iBodyTypeId;
    if (iBodyStyleId) filters.iBodyStyleId = iBodyStyleId;
    if (code) filters.code = code;
    if (name) filters.name = name;
    if (launchYear) filters.launchYear = launchYear;
    if (includeDeleted !== undefined) filters.includeDeleted = includeDeleted;

    const { items, total, currentPage, totalPages, limit: usedLimit } = await this.insurerVariantService.listInsurerVariant(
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
      "Insurer variants retrieved successfully"
    );
  }
  
  @Get('insurer/variant/:id')
  @ApiOperation({ summary: 'Get an insurer variant by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Variant retrieved successfully',
    type: BaseResponse<IInsurerVariantInterface>,
  })
  async getInsurerVariant(
    @Param('id') id: string,
        @Req() req: ExpressRequest,
  ): Promise<BaseResponse<IInsurerVariantInterface>> {
        const meta = extractMeta(req);
    const variant = await this.insurerVariantService.getInsurerVariant(id,meta);
    return ResponseFactory.success(variant, 'Insurer Variant retrieved successfully');
  }

  @Put('insurer/variant/:id')
  @ApiOperation({ summary: 'Update an insurer variant by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Variant updated successfully',
    type: BaseResponse<IInsurerVariantInterface>,
  })
  async updateInsurerVariant(
    @Param('id') id: string,
        @Req() req: ExpressRequest,
    @Body() dto: UpdateInsurerVariantDto,
  ): Promise<BaseResponse<IInsurerVariantInterface>> {
        const meta = extractMeta(req);
    
    const updated = await this.insurerVariantService.updateInsurerVariant({ ...dto, id },meta);
    return ResponseFactory.success(updated, 'Insurer Variant updated successfully');
  }

  @Post('insurer/variant-delete')
  @ApiOperation({ summary: 'Delete insurer variants by IDs' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Variants deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteInsurerVariant(
    @Body() dto: BulkDeleteInsurerVariantDto,
        @Req() req: ExpressRequest,
  ): Promise<BaseResponse<null>> {
        const meta = extractMeta(req);
    await this.insurerVariantService.deleteInsurerVariant(dto,meta);
    return ResponseFactory.success(null, 'Insurer Variants deleted successfully');
  }
}