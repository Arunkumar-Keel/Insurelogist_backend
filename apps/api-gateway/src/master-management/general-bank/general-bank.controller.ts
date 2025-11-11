import { Controller, Get, Post, Body, Param, Put, Query, UseInterceptors, UploadedFile } from '@nestjs/common';
import { ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { bankResponseDto, CreateGeneralBankDto, UpdateGeneralBankDto } from '../dtos/general-bank.dto';
import { GeneralBankService } from './general-bank.service';
import { DeleteDto, PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { FileInterceptor } from '@nestjs/platform-express';
import { FileUploadError } from '@app/shared/interfaces/file-upload.interface';
import { RpcException } from '@nestjs/microservices';

@ApiTags("General Bank")
@Controller("reference")
export class GeneralBankController {
  constructor(private readonly vehicleService: GeneralBankService) {}

  @Post("general/bank")
  @ApiOperation({ summary: "Create a new bank" })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('logo'))
  @ApiResponse({ 
    status: 201, 
    description: ResponseMessages.GENERALBANK.CREATE_SUCCESS, 
    type: BaseResponse<bankResponseDto> 
  })
  async createBank(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreateGeneralBankDto
  ): Promise<BaseResponse<bankResponseDto>> {
    const bank = await this.vehicleService.createGeneralBank(dto, file);
    
    if (!bank) {
      throw new Error('Failed to create bank: response is undefined');
    }

    return ResponseFactory.created(bank, ResponseMessages.GENERALBANK.CREATE_SUCCESS);
  }

  @Get("general/bank/:id")
  @ApiOperation({ summary: "Get a bank by ID" })
  @ApiResponse({ 
    status: 200, 
    description: ResponseMessages.GENERALBANK.FETCH_SUCCESS, 
    type: BaseResponse<bankResponseDto> 
  })
  async getGeneralBank(
    @Param("id") id: string
  ): Promise<BaseResponse<bankResponseDto>> {
    const generalbank = await this.vehicleService.getGeneralBank(id);
    return ResponseFactory.success(generalbank, ResponseMessages.GENERALBANK.FETCH_SUCCESS);
  }

  @Put('general/bank/:id')
  @ApiOperation({ summary: 'Update a bank by ID' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('logo'))
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERALBANK.UPDATE_SUCCESS,
    type: BaseResponse<bankResponseDto>,
  })
  async updateGeneralBank(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UpdateGeneralBankDto,
  ): Promise<BaseResponse<bankResponseDto>> {
    try {
      const updatedBank = await this.vehicleService.updateGeneralBank(id, dto, file);
      return ResponseFactory.success(updatedBank, ResponseMessages.GENERALBANK.UPDATE_SUCCESS);
    } catch (error) {
      if (error instanceof FileUploadError) {
        throw new RpcException({
          message: error.message,
          code: error.code,
          details: error.details,
        });
      }
      throw error;
    }
  }

  @Get("general/bank")
  @ApiOperation({ summary: "List all general Bank with pagination" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERALBANK.FETCH_SUCCESS,
    type: BaseResponse,
  })
  async listGeneralBank(
    @Query() query: PaginationDto
  ): Promise<BaseResponse<any>> {
    const { page, limit, sortBy, sortOrder, dropdown = false, ...filters } = query;
    
    const result = await this.vehicleService.listGeneralBank({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });

    return ResponseFactory.success(
      { 
        items: result.items, 
        total: result.total, 
        page: result.currentPage, 
        limit, 
        totalPages: result.totalPages 
      },
      ResponseMessages.GENERALBANK.FETCH_SUCCESS
    );
  }

  @Post("general/bank-delete")
  @ApiOperation({ summary: "Delete a bank by ID" })
  @ApiResponse({ 
    status: 200, 
    description: ResponseMessages.GENERALBANK.DELETE_SUCCESS, 
    type: BaseResponse<null> 
  })
  async deleteBank(
    @Body() dto: DeleteDto
  ): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteGeneralBank(dto);
    return ResponseFactory.success(null, ResponseMessages.GENERALBANK.DELETE_SUCCESS);
  }
}