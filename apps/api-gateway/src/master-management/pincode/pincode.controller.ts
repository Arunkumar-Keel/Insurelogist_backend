import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { PincodeService } from './pincode.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralPincodeDto, DeletePincodeDto, ListGeneralPincodeDto, SearchGeneralPincodeDto, UpdateGeneralPincodeDto } from './dto/pincode.dto';
import { GeneralPincodeValue } from '../interfaces/motor-general-pincode.interface';

@Controller("reference")
export class PincodeController {
  constructor(private readonly pincodeService: PincodeService) {}

 @Post("general/pincode")
   @ApiOperation({ summary: "Create a new Pincode" })
 
   @ApiResponse({
     status: 201,
     description: "Pincode created successfully",
     type: BaseResponse<CreateGeneralPincodeDto>,
   })
 
 
   async createGeneralPincode(
     @Body() dto: CreateGeneralPincodeDto
   ): Promise<BaseResponse<GeneralPincodeValue>> {
     const pincode = await this.pincodeService.createGeneralPincode(dto);
     return ResponseFactory.created(pincode, "Pincode created successfully");
   }
 
 
   
 
   // Get PincodeList by ID
   @Get("general/pincode/:id")
   @ApiOperation({ summary: "Get a  Pincode by ID" })
   @ApiResponse({
     status: 200,
     description: "Get Pincode retrieved successfully",
     type: BaseResponse<GeneralPincodeValue>,
   })
   async getPincode(
     @Param("id") id: string
   ): Promise<BaseResponse<GeneralPincodeValue>> {
     const PinCodeValue = await this.pincodeService.getPincode(id);
     return ResponseFactory.success(PinCodeValue, "Pincode retrieved successfully");
   }
 
   // List Pincode with pagination
   @Get("general/pincode")
   @ApiOperation({ summary: "Pincode List with pagination" })
   @ApiResponse({
     status: 200,
     description: "Pincode List retrieved successfully",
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
  await this.pincodeService.listPincode(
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
   @Put("general/pincode/:id")
   @ApiOperation({ summary: "Update a Pincode by ID" })
   @ApiResponse({
     status: 200,
     description: "Pincode updated successfully",
     type: BaseResponse<GeneralPincodeValue>,
   })
   async updatePincode(
     @Param("id") id: string,
     @Body() dto: UpdateGeneralPincodeDto
   ): Promise<BaseResponse<GeneralPincodeValue>> {
     const updated = await this.pincodeService.updatePincode({ ...dto, id });
     return ResponseFactory.success(updated, "Pincode updated successfully");
   }
 
   // Delete Pincode
   @Post("general/pincode-delete")
   @ApiOperation({ summary: "Delete a Pincode by ID" })
   @ApiResponse({
     status: 200,
     description: "Pincode deleted successfully",
     type: BaseResponse<null>,
   })
   async deletePincode(
     @Body() dto: DeletePincodeDto
   ): Promise<BaseResponse<null>> {
     await this.pincodeService.deletePincode(dto);
     return ResponseFactory.success(null, "Pincode deleted successfully");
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
