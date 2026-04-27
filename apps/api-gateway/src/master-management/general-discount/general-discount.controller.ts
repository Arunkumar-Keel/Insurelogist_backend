import { Controller, Get, Post, Body, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { GeneralDiscountService } from './general-discount.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralDiscountDto, ListDiscountDto, UpdateGeneralDiscountDto } from './dto/general-discount.dto';
import { DiscountValue } from './interface/general-discount.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller("reference")

export class GeneralDiscountController {
  constructor(private readonly generalDiscountService: GeneralDiscountService) { }

  // Create General Discount
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/discount")
  @ApiOperation({ summary: "Create a  discount" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.GENERAL_DISCOUNT.CREATE_SUCCESS,
    type: BaseResponse<DiscountValue>,
  })
  async CreateGeneralDiscount(
    @Body() dto: CreateGeneralDiscountDto,
    @Req() req: ExpressRequest,

  ): Promise<BaseResponse<DiscountValue>> {
    const meta = extractMeta(req);
    const discount = await this.generalDiscountService.CreateGeneralDiscount(dto, meta);
    return ResponseFactory.created(discount, ResponseMessages.GENERAL_DISCOUNT.CREATE_SUCCESS);
  }



  // Get Discount by ID
 
  @Get("general/discount/:id")
  @ApiOperation({ summary: "Get a General discount by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_DISCOUNT.FETCH_SUCCESS,
    type: BaseResponse<DiscountValue>,
  })
  async GetGeneralDiscount(
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<DiscountValue>> {
    const meta = extractMeta(req);
    const discount = await this.generalDiscountService.GetGeneralDiscount(id, meta);
    return ResponseFactory.success(discount, ResponseMessages.GENERAL_DISCOUNT.FETCH_SUCCESS);
  }

  // List General Discount with pagination
  @Get("general/discount")
  @ApiOperation({ summary: "General Discount with pagination" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_DISCOUNT.FETCH_SUCCESS,
    type: BaseResponse<{ items: DiscountValue[]; total: number }>,
  })

  async listGeneralDiscount(
    @Query() query: ListDiscountDto): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    
    
    const result = await this.generalDiscountService.listGeneralDiscount({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });

    const { items = [], total = 0, currentPage = Number(page) } = result;

    const parsedLimit = Number(limit) || 0;
    const totalPages = Math.ceil(total / parsedLimit);
    return ResponseFactory.success(
      { items, total, page: currentPage, limit: parsedLimit, totalPages },
      ResponseMessages.GENERAL_DISCOUNT.FETCH_SUCCESS
    );
  }

  // Update General Discount
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Put("general/discount/:id")
  @ApiOperation({ summary: "Update a Discount by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_DISCOUNT.UPDATE_SUCCESS,
    type: BaseResponse<DiscountValue>,
  })
  async updateGeneralDiscount(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralDiscountDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<DiscountValue>> {
    const meta = extractMeta(req);
    const updated = await this.generalDiscountService.updateGeneralDiscount({ ...dto, id }, meta);
    return ResponseFactory.success(updated, ResponseMessages.GENERAL_DISCOUNT.UPDATE_SUCCESS);
  }

  // Delete General  Discount
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/discount-delete")
  @ApiOperation({ summary: "Delete a Discount  by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_DISCOUNT.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteGeneralDiscount(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.generalDiscountService.deleteGeneralDiscount(dto, meta);
    return ResponseFactory.success(null, ResponseMessages.GENERAL_DISCOUNT.DELETE_SUCCESS);
  }


}
