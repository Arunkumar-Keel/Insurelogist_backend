

import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralBankDto, DeleteBankDto, UpdateGeneralBankDto } from '../dtos/general-bank.dto';
import { GeneralBankService } from './general-bank.service';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ResponseMessages } from '@app/shared/utils/response-messages';

@ApiTags("General Bank")
@Controller("reference")
export class GeneralBankController {
  constructor(private readonly vehicleService : GeneralBankService) {}

@Post("general/bank")
@ApiOperation({ summary: "Create a new bank" })
@ApiTags('General Bank')
@ApiResponse({ status: 201, description: ResponseMessages.GENERALBANK.CREATE_SUCCESS, type: BaseResponse<CreateGeneralBankDto> })
async createBank(@Body() dto: CreateGeneralBankDto): Promise<BaseResponse<CreateGeneralBankDto>> {
  const bodyType = await this.vehicleService.createGeneralBank(dto);
  return ResponseFactory.created(bodyType, ResponseMessages.GENERALBANK.CREATE_SUCCESS);
}

@Get("general/bank/:id")
@ApiOperation({ summary: "Get a bank by ID" })
@ApiTags('General Bank')
@ApiResponse({ status: 200, description: ResponseMessages.GENERALBANK.FETCH_SUCCESS, type: BaseResponse<CreateGeneralBankDto> })
async getGeneralBank(@Param("id") id: string): Promise<BaseResponse<CreateGeneralBankDto>> {
  const generalbank = await this.vehicleService.getGeneralBank(id);
  return ResponseFactory.success(generalbank, ResponseMessages.GENERALBANK.FETCH_SUCCESS);
}

@Put("general/bank/:id")
@ApiOperation({ summary: "Update a bank by ID" })
@ApiTags('General Bank')
@ApiResponse({ status: 200, description: ResponseMessages.GENERALBANK.UPDATE_SUCCESS, type: BaseResponse<UpdateGeneralBankDto> })
async updateGeneralBank(@Param("id") id: string, @Body() dto: UpdateGeneralBankDto): Promise<BaseResponse<UpdateGeneralBankDto>> {
  const updatedBodyType = await this.vehicleService.updateGeneralBank({ ...dto, id });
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
  const { page = 1, limit = 10 ,  ...filters } = query;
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
  @Body() dto: DeleteBankDto
): Promise<BaseResponse<null>> {
  await this.vehicleService.deleteGeneralBank(dto);
  return ResponseFactory.success(null, ResponseMessages.GENERALBANK.DELETE_SUCCESS);
}
}