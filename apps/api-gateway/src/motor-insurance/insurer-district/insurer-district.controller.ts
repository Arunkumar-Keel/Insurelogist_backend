import { Controller, Get, Post, Body, Param, Query, Put } from '@nestjs/common';
import { InsurerDistrictService } from './insurer-district.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateInsurerDistrictDto, DeleteDistrictDto, PaginationDto, UpdateInsurerDistrictDto } from './dto/insurer-district.dto';
import { InsurerDistrictValue } from './interface/insurer-district.interface';

@Controller('reference')
export class InsurerDistrictController {
  constructor(private readonly insurerDistrictService: InsurerDistrictService) { }

  // Create Insurer District
  @Post("insurer/district")
  @ApiOperation({ summary: 'Create an insurer district' })
  @ApiResponse({
    status: 201,
    description: 'Insurer District created successfully',
    type: BaseResponse<InsurerDistrictValue>,
  })
  async createInsurerDistrict(
    @Body() dto: CreateInsurerDistrictDto,
  ): Promise<BaseResponse<InsurerDistrictValue>> {
    const district = await this.insurerDistrictService.createDistrict(dto);
    return ResponseFactory.created(district, 'Insurer District created successfully');
  }

  // List all Insurer Districts (with pagination)
  @Get('insurer/district')
  @ApiOperation({ summary: 'List insurer districts with pagination' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Districts retrieved successfully',
    type: BaseResponse<{ items: InsurerDistrictValue[]; total: number; page: number; limit: number; totalPages: number }>,
  })
  async listInsurerDistrict(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
 const {
    page ,
    limit ,
    sortBy = "createdAt",
    sortOrder = "desc",
    searchTerm,
    dropdown = false,
    countryId,
    stateId,
  } = query;     const { items, total, currentPage, totalPages, limit: usedLimit } =
    await this.insurerDistrictService.listDistrict(
      {
        page: Number(page),
        limit: Number(limit),
        searchTerm,
        countryId,
        stateId,
      },
      sortBy,
      sortOrder,
      searchTerm,
      dropdown
    );
  // Return standardized response
  return ResponseFactory.success(
    {
      items,
      total,
      page: currentPage,
      limit: usedLimit ?? limit,
      totalPages,
    },
      "Insurer District retrieved successfully"
    );
  }

  // Get Insurer District by ID
  @Get('insurer/district/:id')
  @ApiOperation({ summary: 'Get an insurer district by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer District retrieved successfully',
    type: BaseResponse<InsurerDistrictValue>,
  })
  async getInsurerDistrict(
    @Param('id') id: string,
  ): Promise<BaseResponse<InsurerDistrictValue>> {
    const district = await this.insurerDistrictService.getDistrict(id);
    return ResponseFactory.success(district, 'Insurer District retrieved successfully');
  }

  // Update Insurer District
  @Put('insurer/district/:id')
  @ApiOperation({ summary: 'Update an insurer district by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer District updated successfully',
    type: BaseResponse<InsurerDistrictValue>,
  })
  async updateInsurerDistrict(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerDistrictDto,
  ): Promise<BaseResponse<InsurerDistrictValue>> {
    const updated = await this.insurerDistrictService.updateDistrict({ ...dto, id });
    return ResponseFactory.success(updated, 'Insurer District updated successfully');
  }

  // Delete Insurer District
  @Post('insurer/district-delete')
  @ApiOperation({ summary: 'Delete an insurer district by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer District deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteInsurerDistrict(
     @Body() dto: DeleteDistrictDto
  ): Promise<BaseResponse<null>> {
    await this.insurerDistrictService.deleteDistrict(dto);
    return ResponseFactory.success(null, 'Deleted successfully');
  }

}