import { Controller, Get, Post, Body, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { PincodeService } from './pincode.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralPincodeDto, ListGeneralPincodeDto, SearchGeneralPincodeDto, UpdateGeneralPincodeDto } from './dto/pincode.dto';
import { GeneralPincodeValue } from '../interfaces/motor-general-pincode.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller("reference")

export class PincodeController {
  constructor(private readonly pincodeService: PincodeService) { }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/pincode")
  @ApiOperation({ summary: "Create a new Pincode" })

  @ApiResponse({
    status: 201,
    description: ResponseMessages.GENERAL_PINCODE.CREATE_SUCCESS,
    type: BaseResponse<CreateGeneralPincodeDto>,
  })


  async createGeneralPincode(
    @Body() dto: CreateGeneralPincodeDto,
    @Req() req: ExpressRequest,

  ): Promise<BaseResponse<GeneralPincodeValue>> {
    const meta = extractMeta(req);
    const pincode = await this.pincodeService.createGeneralPincode(dto, meta);
    return ResponseFactory.created(pincode, ResponseMessages.GENERAL_PINCODE.CREATE_SUCCESS);
  }




  // Get PincodeList by ID
  @Get("general/pincode/:id")
  @ApiOperation({ summary: "Get a  Pincode by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_PINCODE.FETCH_SUCCESS,
    type: BaseResponse<GeneralPincodeValue>,
  })
  async getPincode(
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<GeneralPincodeValue>> {
    const meta = extractMeta(req);
    const PinCodeValue = await this.pincodeService.getPincode(id, meta);
    return ResponseFactory.success(PinCodeValue, ResponseMessages.GENERAL_PINCODE.FETCH_SUCCESS);
  }

  // List Pincode with pagination
  @Get("general/pincode")
  @ApiOperation({ summary: "Pincode List with pagination" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_PINCODE.FETCH_SUCCESS,
    type: BaseResponse<{ items: GeneralPincodeValue[]; total: number }>,
  })

  async listPincode(
    @Query() query: ListGeneralPincodeDto
  ): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      searchTerm,
      sortBy = "createdAt",
      sortOrder = "desc",
      dropdown = false,
      isActive,
      countryId,
      stateId,
      cityId,
      districtId,
    } = query;
    const filters: Record<string, any> = {};
    if (isActive !== undefined) filters.isActive = isActive;
    if (countryId) filters.countryId = countryId;
    if (stateId) filters.stateId = stateId;
    if (districtId) filters.districtId = districtId;
    if (cityId) filters.cityId = cityId;

    const { items, total, currentPage, totalPages, limit: usedLimit } =
      await this.pincodeService.listPincode(
        {
          page: Number(page),
          limit: Number(limit),
          searchTerm,
          isActive,
          countryId,
          stateId,
          districtId,
          cityId,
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
      ResponseMessages.GENERAL_PINCODE.FETCH_SUCCESS
    );
  }



  // Update Pincode
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Put("general/pincode/:id")
  @ApiOperation({ summary: "Update a Pincode by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_PINCODE.UPDATE_SUCCESS,
    type: BaseResponse<GeneralPincodeValue>,
  })
  async updatePincode(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralPincodeDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<GeneralPincodeValue>> {
    const meta = extractMeta(req);
    const updated = await this.pincodeService.updatePincode({ ...dto, id }, meta);
    return ResponseFactory.success(updated, ResponseMessages.GENERAL_PINCODE.UPDATE_SUCCESS);
  }

  // Delete Pincode
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/pincode-delete")
  @ApiOperation({ summary: "Delete a Pincode by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_PINCODE.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deletePincode(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.pincodeService.deletePincode(dto, meta);
    return ResponseFactory.success(null, ResponseMessages.GENERAL_PINCODE.DELETE_SUCCESS);
  }

  @Post("general/pincode-search")
  @ApiOperation({ summary: "Create a Pincode Search" })
  @ApiResponse({
    status: 201,
    description: "Pincode retrieved successfully",
    type: BaseResponse<GeneralPincodeValue>,
  })
  async pincodeSearch(
    @Body() searchDto: SearchGeneralPincodeDto,
  ): Promise<BaseResponse<{ items: SearchGeneralPincodeDto[]; total: number }>> {

    const result = await this.pincodeService.pincodeSearch(searchDto);
    return ResponseFactory.success(result, 'Search results retrieved successfully');
  }


}
