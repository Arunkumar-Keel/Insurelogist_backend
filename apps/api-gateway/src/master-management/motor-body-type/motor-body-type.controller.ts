
import { Controller, Get, Post, Body, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { PaginationDto } from '../dtos/pagination.dto';
import { MotorBodyTypeService } from './motor-body-type.service';
import { CreateBodyTypeDto, UpdateBodyTypeDto } from './dto/motor-body-type.dto';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags("Vehicle Body Type")
@Controller("reference")

export class MotorBodyTypeController {
  constructor(private readonly vehicleService: MotorBodyTypeService) { }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("motor/body-type")
  @ApiOperation({ summary: "Create a new body type" })
  @ApiTags('Vehicle Body Type')
  @ApiResponse({ status: 201, description: "Body type created successfully", type: BaseResponse<CreateBodyTypeDto> })
  async createBodyType(@Body() dto: CreateBodyTypeDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<CreateBodyTypeDto>> {
    const meta = extractMeta(req);

    const bodyType = await this.vehicleService.createBodyType(dto, meta);
    return ResponseFactory.created(bodyType, ResponseMessages.BODY_TYPE.CREATE_SUCCESS);
  }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Get("motor/body-type/:id")
  @ApiOperation({ summary: "Get a body type by ID" })
  @ApiTags('Vehicle Body Type')
  @ApiResponse({ status: 200, description: "Body type retrieved successfully", type: BaseResponse<CreateBodyTypeDto> })
  async getBodyType(@Param("id") id: string, @Req() req: ExpressRequest
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const bodyType = await this.vehicleService.getBodyType(id, meta);
    return ResponseFactory.success(bodyType, ResponseMessages.BODY_TYPE.FETCH_SUCCESS);
  }

 
  @Put("motor/body-type/:id")
  @ApiOperation({ summary: "Update a body style by ID" })
  @ApiTags('Vehicle Body Type')
  @ApiResponse({ status: 200, description: "Body type updated successfully", type: BaseResponse })
  async updateBodyType(@Param("id") id: string, @Body() dto: UpdateBodyTypeDto, @Req() req: ExpressRequest
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const updatedBodyType = await this.vehicleService.updateBodyType({ ...dto, id }, meta);
    return ResponseFactory.success(updatedBodyType, ResponseMessages.BODY_TYPE.UPDATE_SUCCESS);
  }

  @Get("motor/body-type")
  @ApiOperation({ summary: "List all body styles with pagination" })
  @ApiTags('Vehicle Body Type')
  @ApiResponse({
    status: 200,
    description: "Body types retrieved successfully",
    type: BaseResponse,
  })
  async listBodyTypes(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
    const { page, limit, sortBy, sortOrder, dropdown = false, ...filters } = query;
    const result = await this.vehicleService.listBodyType({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });
    const { items = [], total = 0, currentPage = page, totalPages = Math.ceil(total / (limit || 0)) } = result;

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      ResponseMessages.BODY_TYPE.FETCH_SUCCESS
    );
  }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("motor/body-type-delete")
  @ApiOperation({ summary: "Delete a body type by ID" })
  @ApiTags('Vehicle Body Type')
  @ApiResponse({ status: 200, description: "Body type deleted successfully", type: BaseResponse<null> })
  async deleteBodyType(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.vehicleService.deleteBodyType(dto, meta);
    return ResponseFactory.success(null, ResponseMessages.BODY_TYPE.DELETE_SUCCESS);
  }

}