

import { Controller, Get, Post, Body, Param, Put, Query, Req } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from '../dtos/general-bank.dto';
import { GeneralBankService } from './general-bank.service';
import { DeleteDto, PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';

@ApiTags("General Bank")
@Controller("reference")
export class GeneralBankController {
  constructor(private readonly vehicleService : GeneralBankService) {}

@Post("general/bank")
@ApiOperation({ summary: "Create a new bank" })
@ApiTags('General Bank')
@ApiResponse({ status: 201, description: ResponseMessages.GENERALBANK.CREATE_SUCCESS, type: BaseResponse<CreateGeneralBankDto> })
async createBank(@Body() dto: CreateGeneralBankDto,
 @Req() req: ExpressRequest,
): Promise<BaseResponse<CreateGeneralBankDto>> {
  const meta = extractMeta(req);
  const bodyType = await this.vehicleService.createGeneralBank(dto,meta);
  return ResponseFactory.created(bodyType, ResponseMessages.GENERALBANK.CREATE_SUCCESS);
}

@Get("general/bank/:id")
@ApiOperation({ summary: "Get a bank by ID" })
@ApiTags('General Bank')
@ApiResponse({ status: 200, description: ResponseMessages.GENERALBANK.FETCH_SUCCESS, type: BaseResponse<CreateGeneralBankDto> })
async getGeneralBank(@Param("id") id: string,
    @Req() req: ExpressRequest
): Promise<BaseResponse<CreateGeneralBankDto>> {
  const meta = extractMeta(req);
  const generalbank = await this.vehicleService.getGeneralBank(id,meta);
  return ResponseFactory.success(generalbank, ResponseMessages.GENERALBANK.FETCH_SUCCESS);
}

@Put("general/bank/:id")
@ApiOperation({ summary: "Update a bank by ID" })
@ApiTags('General Bank')
@ApiResponse({ status: 200, description: ResponseMessages.GENERALBANK.UPDATE_SUCCESS, type: BaseResponse<UpdateGeneralBankDto> })
async updateGeneralBank(@Param("id") id: string, @Body() dto: UpdateGeneralBankDto,    @Req() req: ExpressRequest
): Promise<BaseResponse<UpdateGeneralBankDto>> {
  const meta = extractMeta(req);
  const updatedBodyType = await this.vehicleService.updateGeneralBank({ ...dto, id },meta);
  return ResponseFactory.success(updatedBodyType, ResponseMessages.GENERALBANK.UPDATE_SUCCESS);
}

@Get("general/bank")
@ApiOperation({ summary: "List all general Bank with pagination" })
@ApiTags('General Bank')
@ApiResponse({
  status: 200,
  description: ResponseMessages.GENERALBANK.FETCH_SUCCESS,
  type: BaseResponse,
})
async listGeneralBank(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
  const { page , limit ,  ...filters } = query;
  const { items, total, currentPage, totalPages } = await this.vehicleService.listGeneralBank({ page, limit ,  ...filters });

  return ResponseFactory.success(
    { items, total, page: currentPage, limit, totalPages },
    ResponseMessages.GENERALBANK.FETCH_SUCCESS
  );
}

@Post("general/bank-delete")
@ApiOperation({ summary: "Delete a bank by ID" })
@ApiTags('General Bank')
@ApiResponse({ status: 200, description: ResponseMessages.GENERALBANK.DELETE_SUCCESS, type: BaseResponse<null> })
async deleteBank(
  @Body() dto: DeleteDto,
  @Req() req: ExpressRequest
): Promise<BaseResponse<null>> {
  const meta = extractMeta(req);
  await this.vehicleService.deleteGeneralBank(dto,meta);
  return ResponseFactory.success(null, ResponseMessages.GENERALBANK.DELETE_SUCCESS);
}
}