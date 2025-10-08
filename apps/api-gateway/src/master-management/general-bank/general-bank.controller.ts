

import { Controller, Get, Post, Body, Param, Delete, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { PaginationDto } from '../dtos/pagination.dto';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from '../dtos/general-bank.dto';
import { GeneralBankService } from './general-bank.service';

@ApiTags("General Bank")
@Controller("reference")
export class GeneralBankController {
  constructor(private readonly vehicleService : GeneralBankService) {}

     
    @Post("motor/general_bank")
@ApiOperation({ summary: "Create a new bank" })
@ApiTags('General Bank')
@ApiResponse({ status: 201, description: "Bank created successfully", type: BaseResponse<CreateGeneralBankDto> })
async createBank(@Body() dto: CreateGeneralBankDto): Promise<BaseResponse<CreateGeneralBankDto>> {
  const bodyType = await this.vehicleService.createGeneralBank(dto);
  return ResponseFactory.created(bodyType, "Bank created successfully");
}

@Get("motor/general_bank/:iplBankId")
@ApiOperation({ summary: "Get a bank by ID" })
@ApiTags('General Bank')
@ApiResponse({ status: 200, description: "Body type retrieved successfully", type: BaseResponse<CreateGeneralBankDto> })
async getGeneralBank(@Param("iplBankId") iplBankId: string): Promise<BaseResponse<CreateGeneralBankDto>> {
  const generalbank = await this.vehicleService.getGeneralBank(iplBankId);
  return ResponseFactory.success(generalbank, "Body type retrieved successfully");
}

@Put("motor/general_bank/:iplBankId")
@ApiOperation({ summary: "Update a bank by ID" })
@ApiTags('General Bank')
@ApiResponse({ status: 200, description: "bank updated successfully", type: BaseResponse<UpdateGeneralBankDto> })
async updateGeneralBank(@Param("iplBankId") iplBankId: string, @Body() dto: UpdateGeneralBankDto): Promise<BaseResponse<UpdateGeneralBankDto>> {
  const updatedBodyType = await this.vehicleService.updateGeneralBank({ ...dto, iplBankId });
  return ResponseFactory.success(updatedBodyType, "Bank updated successfully");
}

@Get("motor/general_bank")
@ApiOperation({ summary: "List all general Bank with pagination" })
@ApiTags('General Bank')
@ApiResponse({
  status: 200,
  description: "general bank retrieved successfully",
  type: BaseResponse,
})
async listGeneralBank(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
  const { page = 1, limit = 10 } = query;
  const { items, total, currentPage, totalPages } = await this.vehicleService.listGeneralBank({ page, limit });

  return ResponseFactory.success(
    { items, total, page: currentPage, limit, totalPages },
    "Bank retrieved successfully"
  );
}

@Delete("motor/general_bank/:iplBankId")
@ApiOperation({ summary: "Delete a bank by ID" })
@ApiTags('General Bank')
@ApiResponse({ status: 200, description: "bank deleted successfully", type: BaseResponse<null> })
async deleteBank(@Param("iplBankId") iplBankId: string): Promise<BaseResponse<null>> {
  await this.vehicleService.deleteGeneralBank(iplBankId);
  return ResponseFactory.success(null, "bank deleted successfully");
}
    
}