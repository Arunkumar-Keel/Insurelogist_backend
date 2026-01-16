
import { Controller, Get, Post, Body, Param, Delete, Put, Query, UseGuards, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateInsurerRegistryDto, UpdateInsurerRegistryDto, ListInsurerRegistryDto, DeleteInsurerRegistryDto } from '../dtos/insurer-rigistry.dto';
import { InsurerRegistryService } from './insurer-registry.service';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
@ApiTags('Insurer Registry')
@Controller('reference/api-engine')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class InsurerRegistryController {
  constructor(
    private readonly insurerRegistryClientService: InsurerRegistryService
  ) {}

  @Post('insurer-registry')
  @ApiOperation({ summary: 'Create a new Insurer Registry with products' })
  @ApiResponse({
    status: 201,
    description: 'Insurer registry created successfully',
  })
  async createInsurerRegistry(
    @Body() dto: CreateInsurerRegistryDto,
        @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
        const meta = extractMeta(req);
    const data = await this.insurerRegistryClientService.createInsurerRegistry(dto,meta);
    return ResponseFactory.created(data, 'Insurer registry created successfully');
  }

  @Get('insurer-registry/:id')
  @ApiOperation({ summary: 'Get insurer registry by ID with all products' })
  @ApiResponse({
    status: 200,
    description: 'Insurer registry retrieved successfully',
  })
  async getInsurerRegistry(
    @Param('id') id: string,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
        const meta = extractMeta(req);
    const data = await this.insurerRegistryClientService.getInsurerRegistry(id,meta);
    return ResponseFactory.success(data, 'Insurer registry retrieved successfully');
  }

  @Put('insurer-registry/:id')
  @ApiOperation({ summary: 'Update insurer registry and products' })
  @ApiResponse({
    status: 200,
    description: 'Insurer registry updated successfully',
  })
  async updateInsurerRegistry(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerRegistryDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
        const meta = extractMeta(req);
    const data = await this.insurerRegistryClientService.updateInsurerRegistry({
      ...dto,
      id,
    },meta);
    return ResponseFactory.success(data, 'Insurer registry updated successfully');
  }

  @Get('insurer-registry')
  @ApiOperation({ summary: 'List insurer registries with pagination and filters' })
  @ApiResponse({
    status: 200,
    description: 'Insurer registries retrieved successfully',
  })
  async listInsurerRegistries(
    @Query() query: ListInsurerRegistryDto,
  ): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10, ...filters } = query;
    
    const result = await this.insurerRegistryClientService.listInsurerRegistries({
      page,
      limit,
      ...filters,
    });
    
    const responseData = { 
      insurer_registries: result.insurer_registries, 
      total_count: result.total_count, 
      page: result.page, 
      limit, 
      page_size: result.page_size 
    };
    
    return ResponseFactory.success(
      responseData,
      'Insurer registries retrieved successfully',
    );
  }

  @Post('insurer-registry/delete')
  @ApiOperation({ summary: 'Soft delete insurer registries and all products' })
  @ApiResponse({
    status: 200,
    description: 'Insurer registries deleted successfully',
  })
  async deleteInsurerRegistries(
    @Body() dto: DeleteInsurerRegistryDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
        const meta = extractMeta(req);
    const result = await this.insurerRegistryClientService.deleteInsurerRegistries(dto,meta);
    return ResponseFactory.success(result, 'Insurer registries deleted successfully');
  }
}