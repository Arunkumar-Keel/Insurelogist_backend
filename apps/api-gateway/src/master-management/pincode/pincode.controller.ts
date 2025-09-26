import { Controller, Get, Post, Body, Param, Delete, Put } from '@nestjs/common';
import { PincodeService } from './pincode.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralPincodeDto, ListGeneralPincodeDto, SearchGeneralPincodeDto, UpdateGeneralPincodeDto } from './dto/pincode.dto';
import { GeneralPincodeValue } from '../interfaces/motor-general-pincode.interface';

@Controller("reference")
export class PincodeController {
  constructor(private readonly pincodeService: PincodeService) {}

 @Post("motor/general-pincode-create")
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
 
 
   // List all Pincode (without pagination)
   @Get("motor/pincode-list-all")
   @ApiOperation({ summary: "List all  Pincode" })
   @ApiResponse({
     status: 200,
     description: "Pincode List Retrieved Successfully",
     type: BaseResponse<GeneralPincodeValue[]>,
   })
   async listPincodeAll(): Promise<BaseResponse<GeneralPincodeValue[]>> {
     const list = await this.pincodeService.listPincodeAll();
     return ResponseFactory.success(list, "Pincode list retrieved successfully");
   }
 
   // Get PincodeList by ID
   @Get("motor/pincode/:id")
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
   @Post("motor/pincode-list")
   @ApiOperation({ summary: "Pincode List with pagination" })
   @ApiResponse({
     status: 200,
     description: "Pincode List retrieved successfully",
     type: BaseResponse<{ items: GeneralPincodeValue[]; total: number }>,
   })
 
   async listPincode(
     @Body() dto: ListGeneralPincodeDto
   ): Promise<BaseResponse<{ items: GeneralPincodeValue[]; total: number }>> {
     const pincodeList = await this.pincodeService.listPincode(dto);
 
     const result = {
       items: pincodeList,
       total: pincodeList.length,
     };
 
     return ResponseFactory.success(result, "Pincode list retrieved successfully");
   }
 
   // Update Pincode
   @Put("motor/pincode-update/:id")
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
   @Delete("motor/delete-pincode/:id")
   @ApiOperation({ summary: "Delete a Pincode by ID" })
   @ApiResponse({
     status: 200,
     description: "Pincode deleted successfully",
     type: BaseResponse<null>,
   })
   async deletePincode(
     @Param("id") id: string
   ): Promise<BaseResponse<null>> {
     await this.pincodeService.deletePincode(id);
     return ResponseFactory.success(null, "Pincode deleted successfully");
   }
 
   @Post("motor/pincode-search")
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
