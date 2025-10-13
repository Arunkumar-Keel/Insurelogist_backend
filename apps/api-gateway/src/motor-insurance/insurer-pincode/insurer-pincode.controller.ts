import { Controller, Get, Post, Body, Param, Query, Put } from '@nestjs/common';
import { InsurerPincodeService } from './insurer-pincode.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateInsurerPincodeDto, DeletePincodeDto, ListInsurerPincodeDto, UpdateInsurerPincodeDto } from './dto/insurer-pincode.dto';
import { InsurerPincodeValue } from './interface/insurer-pincode.interface';

@Controller('reference')
export class InsurerPincodeController {
  constructor(private readonly insurerPincodeService: InsurerPincodeService) {}

  @Post("insurer/pincode")
    @ApiOperation({ summary: "Create a new Pincode" })
  
    @ApiResponse({
      status: 201,
      description: "Pincode created successfully",
      type: BaseResponse<CreateInsurerPincodeDto>,
    })
  
  
    async createInsurerPincode(
      @Body() dto: CreateInsurerPincodeDto
    ): Promise<BaseResponse<InsurerPincodeValue>> {
      const pincode = await this.insurerPincodeService.createInsurerPincode(dto);
      return ResponseFactory.created(pincode, "Pincode created successfully");
    }
  
  
  
  
    // Get PincodeList by ID
    @Get("insurer/pincode/:id")
    @ApiOperation({ summary: "Get a  Pincode by ID" })
    @ApiResponse({
      status: 200,
      description: "Get Pincode retrieved successfully",
      type: BaseResponse<InsurerPincodeValue>,
    })
    async getPincode(
      @Param("id") id: string
    ): Promise<BaseResponse<InsurerPincodeValue>> {
      const PinCodeValue = await this.insurerPincodeService.getPincode(id);
      return ResponseFactory.success(PinCodeValue, "Pincode retrieved successfully");
    }
  
    // List Pincode with pagination
    @Get("insurer/pincode")
    @ApiOperation({ summary: "Pincode List with pagination" })
    @ApiResponse({
      status: 200,
      description: "Pincode List retrieved successfully",
      type: BaseResponse<{ items: InsurerPincodeValue[]; total: number }>,
    })
  
    async listPincode(@Query() query: ListInsurerPincodeDto): Promise<BaseResponse<any>> {
      const {
    page,
    limit,
    searchTerm,
    sortBy = "createdAt",
    sortOrder = "desc",
    dropdown = false,
    active,
    countryId,
    stateId,
    districtId,
  } = query;

  // Build filters
  const filters: Record<string, any> = {};
  if (active !== undefined) filters.active = active;
  if (countryId) filters.countryId = countryId;
  if (stateId) filters.stateId = stateId;
  if (districtId) filters.districtId = districtId;

 const { items, total, currentPage, totalPages, limit: usedLimit } =
  await this.insurerPincodeService.listPincode(
    {
      page: Number(page),
      limit: Number(limit),
      searchTerm,
      active,
      countryId,
      stateId,
      districtId,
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
          "Pincode list retrieved successfully"
        );
    }
  
    // Update Pincode
    @Put("insurer/pincode/:id")
    @ApiOperation({ summary: "Update a Pincode by ID" })
    @ApiResponse({
      status: 200,
      description: "Pincode updated successfully",
      type: BaseResponse<InsurerPincodeValue>,
    })
    async updatePincode(
      @Param("id") id: string,
      @Body() dto: UpdateInsurerPincodeDto
    ): Promise<BaseResponse<InsurerPincodeValue>> {
      const updated = await this.insurerPincodeService.updatePincode({ ...dto, id });
      return ResponseFactory.success(updated, "Pincode updated successfully");
    }
  
    // Delete Pincode
    @Post("insurer/pincode-delete")
    @ApiOperation({ summary: "Delete a Pincode by ID" })
    @ApiResponse({
      status: 200,
      description: "Pincode deleted successfully",
      type: BaseResponse<null>,
    })
    async deletePincode(
     @Body() dto: DeletePincodeDto
    ): Promise<BaseResponse<null>> {
      await this.insurerPincodeService.deletePincode(dto);
      return ResponseFactory.success(null, "Deleted successfully");
    }
  
  }