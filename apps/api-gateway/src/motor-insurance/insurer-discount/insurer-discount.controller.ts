import { Controller, Get, Post, Body, Param, Delete, Query, Put } from '@nestjs/common';
import { InsurerDiscountService } from './insurer-discount.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { InsurerDiscountValue } from './interface/insurer-dicount.interface';
import { CreateInsurerDiscountDto, DeleteDiscountDto, ListDiscountDto, UpdateInsurerDiscountDto } from './dto/insurer-discount.dto';

@Controller("reference")
export class InsurerDiscountController {
  constructor(private readonly insurerDiscountService: InsurerDiscountService) {}

  @Post("insurer/discount")
   @ApiOperation({ summary: "Create a  discount" })
   @ApiResponse({
     status: 201,
     description: "Insurer discount created successfully",
     type: BaseResponse<InsurerDiscountValue>,
   })
   async CreateInsurerDiscount(
     @Body() dto: CreateInsurerDiscountDto
   ): Promise<BaseResponse<InsurerDiscountValue>> {
     const discount = await this.insurerDiscountService.CreateInsurerDiscount(dto);
     return ResponseFactory.created(discount, "Insurer Discount created successfully");
   }
 
 
 
   // Get Discount by ID
   @Get("insurer/discount/:id")
   @ApiOperation({ summary: "Get a Insurer discount by ID" })
   @ApiResponse({
     status: 200,
     description: "Insurer Discount retrieved successfully",
     type: BaseResponse<InsurerDiscountValue>,
   })
   async GetInsurerDiscount(
     @Param("id") id: string
   ): Promise<BaseResponse<InsurerDiscountValue>> {
     const discount = await this.insurerDiscountService.GetInsurerDiscount(id);
     return ResponseFactory.success(discount, " Insurer Discount successfully");
   }
 
   // List  Discount with pagination
   @Get("insurer/discount")
   @ApiOperation({ summary: "Insurer Discount with pagination" })
   @ApiResponse({
     status: 200,
     description: "Insurer Discount retrieved successfully",
     type: BaseResponse<{ items: InsurerDiscountValue[]; total: number }>,
   })
 
   async listInsurerDiscount(
     @Query() query: ListDiscountDto): Promise<BaseResponse<any>> {
 const {
     page,
     limit,
     sortBy ,
     sortOrder ,
     dropdown = false,
     ...filters
   } = query;    
     const result = await this.insurerDiscountService.listInsurerDiscount({
     page: Number(page),
     limit: Number(limit),
     filters,
     sortBy,
     sortOrder,
     dropdown,
   });
     const { items = [], total = 0, currentPage = page, totalPages = Math.ceil(total / limit) } = result;
 
     return ResponseFactory.success(
       { items, total, page: currentPage, limit, totalPages },
       "Insurer Discount retrieved successfully"
     );
   }
 
   // Update  Discount
   @Put("insurer/discount/:id")
   @ApiOperation({ summary: "Update a Discount by ID" })
   @ApiResponse({
     status: 200,
     description: "Discount updated successfully",
     type: BaseResponse<InsurerDiscountValue>,
   })
   async updateInsurerDiscount(
     @Param("id") id: string,
     @Body() dto: UpdateInsurerDiscountDto
   ): Promise<BaseResponse<InsurerDiscountValue>> {
     const updated = await this.insurerDiscountService.updateInsurerDiscount({ ...dto, id });
     return ResponseFactory.success(updated, "Discount  updated successfully");
   }
 
   // Delete  Discount
   @Post("insurer/discount-delete")
   @ApiOperation({ summary: "Delete a Discount  by ID" })
   @ApiResponse({
     status: 200,
     description: "Insurer Discount  deleted successfully",
     type: BaseResponse<null>,
   })
   async deleteInsurerDiscount(
      @Body() dto: DeleteDiscountDto
   ): Promise<BaseResponse<null>> {
     await this.insurerDiscountService.deleteInsurerDiscount(dto);
     return ResponseFactory.success(null, "Deleted successfully");
   }
 
 
}
