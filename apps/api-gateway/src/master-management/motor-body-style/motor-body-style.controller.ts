
import { Controller, Get, Post, Body, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { MotorBodyStyleService } from './motor-body-style.service';
import { BodyStyleListDto, CreateBodyStyleDto, UpdateBodyStyleDto } from '../dtos/motor-body-style.dto';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags("Vehicle Body Style")
@Controller("reference")

export class MotorBodyStyleController {
  constructor(private readonly vehicleService: MotorBodyStyleService) { }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("motor/bodystyle")
  @ApiOperation({ summary: "Create a new body style" })
  @ApiResponse({ status: 201, description: "Body style created successfully", type: BaseResponse<CreateBodyStyleDto> })
  async createBodyStyle(@Body() dto: CreateBodyStyleDto, @Req() req: ExpressRequest,): Promise<BaseResponse<CreateBodyStyleDto>> {
    const meta = extractMeta(req);
    const bodyStyle = await this.vehicleService.createBodyStyle(dto, meta);
    return ResponseFactory.created(bodyStyle, "Body style created successfully");
  }
 
  @Get("motor/bodystyle/:id")
  @ApiOperation({ summary: "Get a body style by ID" })
  @ApiTags('Vehicle Body Style')
  @ApiResponse({ status: 200, description: "Body style retrieved successfully", type: BaseResponse<CreateBodyStyleDto> })
  async getBodyStyle(@Param("id") id: string, @Req() req: ExpressRequest
  ): Promise<BaseResponse<CreateBodyStyleDto>> {
    const meta = extractMeta(req);
    const bodyStyle = await this.vehicleService.getBodyStyle(id, meta);
    return ResponseFactory.success(bodyStyle, "Body style retrieved successfully");
  }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Put("motor/bodystyle/:id")
  @ApiOperation({ summary: "Update a body style by ID" })
  @ApiTags('Vehicle Body Style')
  @ApiResponse({ status: 200, description: "Body style updated successfully", type: BaseResponse<UpdateBodyStyleDto> })
  async updateBodyStyle(@Param("id") id: string, @Body() dto: UpdateBodyStyleDto, @Req() req: ExpressRequest
  ): Promise<BaseResponse<UpdateBodyStyleDto>> {
    const meta = extractMeta(req);
    const updatedBodyStyle = await this.vehicleService.updateBodyStyle({ ...dto, id }, meta);
    return ResponseFactory.success(updatedBodyStyle, "Body style updated successfully");
  }

  @Get("motor/bodystyles")
  @ApiOperation({ summary: "List all body styles with pagination" })
  @ApiTags('Vehicle Body Style')
  @ApiResponse({
    status: 200,
    description: "Body styles retrieved successfully",
    type: BaseResponse,
  })
  async listBodyStyles(@Query() query: BodyStyleListDto): Promise<BaseResponse<any>> {
    const { page, limit, ...filters } = query;

    const { items, total, currentPage, totalPages } = await this.vehicleService.listBodyStyle({
      page,
      limit,
      ...filters
    });

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      "Body styles retrieved successfully"
    );
  }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("motor/bodystyle-delete")
  @ApiOperation({ summary: "Delete a body style by ID" })
  @ApiTags('Vehicle Body Style')
  @ApiResponse({ status: 200, description: "Body style deleted successfully", type: BaseResponse<null> })
  async deleteBodyStyle(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.vehicleService.deleteBodyStyle(dto, meta);
    return ResponseFactory.success(null, "Body style deleted successfully");
  }
}