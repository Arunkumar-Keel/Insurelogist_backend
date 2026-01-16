import { Controller, Get, Post, Body, Param, Query, Put, Req, UseGuards } from '@nestjs/common';
import { InsurerPincodeService } from './insurer-pincode.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import {
  CreateInsurerPincodeDto,
  DeletePincodeDto,
  ListInsurerPincodeDto,
  UpdateInsurerPincodeDto,
} from './dto/insurer-pincode.dto';
import { InsurerPincodeValue } from './interface/insurer-pincode.interface';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller('reference')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class InsurerPincodeController {
  constructor(private readonly insurerPincodeService: InsurerPincodeService) {}

  @Post('insurer/pincode')
  @ApiOperation({ summary: 'Create a new Pincode' })
  @ApiResponse({
    status: 201,
    description: 'Pincode created successfully',
    type: BaseResponse<CreateInsurerPincodeDto>,
  })
  async createInsurerPincode(
    @Body() dto: CreateInsurerPincodeDto,
    @Req() req: ExpressRequest,
    
  ): Promise<BaseResponse<InsurerPincodeValue>> {
    const meta = extractMeta(req);
    const pincode = await this.insurerPincodeService.createInsurerPincode(dto,meta);
    return ResponseFactory.created(pincode, 'Pincode created successfully');
  }

  @Get('insurer/pincode/:id')
  @ApiOperation({ summary: 'Get a Pincode by ID' })
  @ApiResponse({
    status: 200,
    description: 'Pincode retrieved successfully',
    type: BaseResponse<InsurerPincodeValue>,
  })
  async getPincode(@Param('id') id: string,@Req() req: ExpressRequest): Promise<BaseResponse<InsurerPincodeValue>> {
    const meta = extractMeta(req);
    const pinCodeValue = await this.insurerPincodeService.getPincode(id,meta);
    return ResponseFactory.success(pinCodeValue, 'Pincode retrieved successfully');
  }

  @Get('insurer/pincode')
  @ApiOperation({ summary: 'List Pincodes with pagination' })
  @ApiResponse({
    status: 200,
    description: 'Pincode list retrieved successfully',
    type: BaseResponse<{ items: InsurerPincodeValue[]; total: number }>,
  })
  async listPincode(@Query() query: ListInsurerPincodeDto): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      searchTerm,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      dropdown = false,
      isActive,
      iCityId,
      gInsurerId,
      pinCode,
    } = query;

    const filters: Record<string, any> = {};
    if (isActive !== undefined) filters.isActive = isActive;
    if (iCityId) filters.iCityId = iCityId;
    if (gInsurerId) filters.gInsurerId = gInsurerId;
    if (pinCode) filters.pinCode = pinCode;

    const { items, total, currentPage, totalPages, limit: usedLimit } =
      await this.insurerPincodeService.listPincode(
        {
          page: Number(page),
          limit: Number(limit),
          searchTerm,
          ...filters,
        },
        sortBy,
        sortOrder,
        dropdown,
      );

    return ResponseFactory.success(
      {
        items,
        total,
        page: currentPage,
        limit: usedLimit ?? Number(limit),
        totalPages,
      },
      'Pincode list retrieved successfully',
    );
  }

  @Put('insurer/pincode/:id')
  @ApiOperation({ summary: 'Update a Pincode by ID' })
  @ApiResponse({
    status: 200,
    description: 'Pincode updated successfully',
    type: BaseResponse<InsurerPincodeValue>,
  })
  async updatePincode(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerPincodeDto,
   @Req() req: ExpressRequest

  ): Promise<BaseResponse<InsurerPincodeValue>> {
    const meta = extractMeta(req);
    const updated = await this.insurerPincodeService.updatePincode({ ...dto, id },meta);
    return ResponseFactory.success(updated, 'Pincode updated successfully');
  }

  @Post('insurer/pincode-delete')
  @ApiOperation({ summary: 'Delete Pincodes by IDs' })
  @ApiResponse({
    status: 200,
    description: 'Pincode deleted successfully',
    type: BaseResponse<null>,
  })
  async deletePincode(@Body() dto: DeletePincodeDto,@Req() req: ExpressRequest): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.insurerPincodeService.deletePincode(dto,meta);
    return ResponseFactory.success(null, 'Deleted successfully');
  }
}
