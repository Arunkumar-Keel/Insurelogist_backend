import { Controller, Get, Post, Body, Param, Delete, Put } from '@nestjs/common';
import { GeneralDiscountService } from './general-discount.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralDiscountDto, ListDiscountDto, UpdateGeneralDiscountDto } from './dto/general-discount.dto';
import { DiscountValue } from './interface/general-discount.interface';

@Controller('general-discount')
export class GeneralDiscountController {
  constructor(private readonly generalDiscountService: GeneralDiscountService) {}

  // Create General Discount
    @Post("motor/general-discount")
    @ApiOperation({ summary: "Create a  discount" })
    @ApiResponse({
      status: 201,
      description: "General discount created successfully",
      type: BaseResponse<DiscountValue>,
    })
    async CreateGeneralDiscount(
      @Body() dto: CreateGeneralDiscountDto
    ): Promise<BaseResponse<DiscountValue>> {
      const discount = await this.generalDiscountService.CreateGeneralDiscount(dto);
      return ResponseFactory.created(discount, "General Discount created successfully");
    }
  
    // List all General Discount (without pagination)
    @Get("motor/general-discount-list-all")
    @ApiOperation({ summary: "List all General Discount" })
    @ApiResponse({
      status: 200,
      description: "General Discount retrieved successfully",
      type: BaseResponse<DiscountValue[]>,
    })
    async ListGeneralDiscountAll(): Promise<BaseResponse<DiscountValue[]>> {
      const list = await this.generalDiscountService.ListGeneralDiscountAll();
      return ResponseFactory.success(list, "General Discount retrieved successfully");
    }
  
    // Get Discount by ID
    @Get("motor/general-discount/:id")
    @ApiOperation({ summary: "Get a General discount by ID" })
    @ApiResponse({
      status: 200,
      description: "General Discount retrieved successfully",
      type: BaseResponse<DiscountValue>,
    })
    async GetGeneralDiscount(
      @Param("id") id: string
    ): Promise<BaseResponse<DiscountValue>> {
      const discount = await this.generalDiscountService.GetGeneralDiscount(id);
      return ResponseFactory.success(discount, "General Discount  Master successfully");
    }
  
    // List General Discount with pagination
    @Post("motor/general-discount-list")
    @ApiOperation({ summary: "General Discount with pagination" })
    @ApiResponse({
      status: 200,
      description: "General Discount retrieved successfully",
      type: BaseResponse<{ items: DiscountValue[]; total: number }>,
    })
  
    async listGeneralDiscount(
      @Body() dto: ListDiscountDto
    ): Promise<BaseResponse<{ items: DiscountValue[]; total: number }>> {
      const { page, limit } = dto;
      const result = await this.generalDiscountService.listGeneralDiscount(page, limit);
      return ResponseFactory.success(result, "General Discount retrieved successfully");
    }
  
    // Update General Discount
    @Put("motor/general-discount-update/:id")
    @ApiOperation({ summary: "Update a Discount by ID" })
    @ApiResponse({
      status: 200,
      description: "Discount updated successfully",
      type: BaseResponse<DiscountValue>,
    })
    async updateGeneralDiscount(
      @Param("id") id: string,
      @Body() dto: UpdateGeneralDiscountDto
    ): Promise<BaseResponse<DiscountValue>> {
      const updated = await this.generalDiscountService.updateGeneralDiscount({ ...dto, id });
      return ResponseFactory.success(updated, "Discount  updated successfully");
    }
  
    // Delete General  Discount
    @Delete("motor/general-discount/:id")
    @ApiOperation({ summary: "Delete a Discount  by ID" })
    @ApiResponse({
      status: 200,
      description: "General Discount  deleted successfully",
      type: BaseResponse<null>,
    })
    async deleteGeneralDiscount(
      @Param("id") id: string
    ): Promise<BaseResponse<null>> {
      await this.generalDiscountService.deleteGeneralDiscount(id);
      return ResponseFactory.success(null, "General Discount deleted successfully");
    }
   
  
}
