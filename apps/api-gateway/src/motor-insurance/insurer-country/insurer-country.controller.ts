import { Controller, Get, Post, Put, Body, Param, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { InsurerCountryService } from './insurer-country.service';
import { InsurerCountryValue } from './interface/insurer-country.interface';
import { CreateInsurerCountryDto, DeleteCountriesDto, PaginationDto, UpdateInsurerCountryDto } from './dto/insurer-country.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';
@Controller('reference')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class InsurerCountryController {
  constructor(private readonly insurerCountryService: InsurerCountryService) {}

  // Create Insurer Country
  @Post("insurer/country")
  @ApiOperation({ summary: 'Create an insurer country' })
  @ApiResponse({
    status: 201,
    description: 'Insurer Country created successfully',
    type: BaseResponse<InsurerCountryValue>,
  })
  async CreateInsurerCountry(
    @Body() dto: CreateInsurerCountryDto,
    @Req() req: ExpressRequest,
    
  ): Promise<BaseResponse<InsurerCountryValue>> {
      const meta = extractMeta(req);
    const country = await this.insurerCountryService.CreateInsurerCountry(dto,meta);
    return ResponseFactory.created(country, 'Insurer Country created successfully');
  }

  // List all Insurer Countries (with pagination)
  @Get('insurer/country')
  @ApiOperation({ summary: 'List insurer countries with pagination' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Countries retrieved successfully',
    type: BaseResponse<InsurerCountryValue[]>,
  })
  async ListInsurerCountryAll(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
    const {
    page,
    limit,
    sortBy = "createdAt",
    sortOrder = "desc",
    searchTerm,
    dropdown = false,
    isActive,          
  } = query;


  const filters: Record<string, any> = {
    isActive,
  };

  const { items, total, currentPage, totalPages, limit: usedLimit } =
    await this.insurerCountryService.listInsurerCountry(
      {
        page: Number(page),
        limit: Number(limit),
        ...filters,
        searchTerm,
      },
      sortBy,
      sortOrder,
      searchTerm,
      dropdown
    );

  return ResponseFactory.success(
    {
      items,
      total,
      page: currentPage,
      limit: usedLimit,
      totalPages,
    },
      "Insurer Countries retrieved successfully"
    );

  }
  
  // Get Insurer Country by ID
  @Get('insurer/country/:id')
  @ApiOperation({ summary: 'Get an insurer country by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Country retrieved successfully',
    type: BaseResponse<InsurerCountryValue>,
  })
  async GetInsurerCountry(
    @Param('id') id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<InsurerCountryValue>> {
        const meta = extractMeta(req);
    const country = await this.insurerCountryService.GetInsurerCountry(id,meta);
    return ResponseFactory.success(country, 'Insurer Country retrieved successfully');
  }

 

  // Update Insurer Country
  @Put('insurer/country/:id')
  @ApiOperation({ summary: 'Update an insurer country by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Country updated successfully',
    type: BaseResponse<InsurerCountryValue>,
  })
  async updateInsurerCountry(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerCountryDto,
     @Req() req: ExpressRequest

  ): Promise<BaseResponse<InsurerCountryValue>> {
      const meta = extractMeta(req);
    const updated = await this.insurerCountryService.updateInsurerCountry({ ...dto, id,meta });
    return ResponseFactory.success(updated, 'Insurer Country updated successfully');
  }

  // Delete Insurer Country
  @Post('insurer/country-delete')
  @ApiOperation({ summary: 'Delete an insurer country by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Country deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteInsurerCountry(
     @Body() dto: DeleteCountriesDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
      const meta = extractMeta(req);
    await this.insurerCountryService.deleteInsurerCountry(dto,meta);
    return ResponseFactory.success(null, 'Deleted successfully');
  }
}
