import { Controller, Post, Body, Req, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { VahaanService } from './vaahan.service';
import { Vaahan } from './interface/vaahan.interface';
import { CreateVaahanDto } from './dto/vahaan.dto';

@Controller('orchestration')

export class VaahanController {
  constructor(private readonly vahaanService: VahaanService) { }
  @Post("vaahan")
  @ApiOperation({ summary: "Create a new Vahaan" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.WORKFLOW_BINDING.CREATE_SUCCESS,
    type: BaseResponse<Vaahan>,
  })
  async createVaahan(
    @Body() dto: CreateVaahanDto,
    @Req() req: ExpressRequest,

  ): Promise<BaseResponse<Vaahan>> {
    const meta = extractMeta(req);
    const vahaan = await this.vahaanService.createVaahan(dto, meta);

    return ResponseFactory.created(vahaan, ResponseMessages.WORKFLOW_BINDING.CREATE_SUCCESS);
  }

    @Get('vaahan/:vehicleno')
  @ApiOperation({ summary: 'Get vehicle by vehicle number' })
  @ApiResponse({
    status: 200,
    description: 'Vehicle retrieved successfully',
    type: BaseResponse<Vaahan>,
  })
  async getVaahanByVehicleNo(
    @Param('vehicleno') vehicleno: string,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<Vaahan>> {
    const meta = extractMeta(req);

    const data = await this.vahaanService.getVaahanByVehicleNo(
      vehicleno,
      meta,
    );

    return ResponseFactory.success(
      data,
      'Vehicle retrieved successfully',
    );
  }
  
}