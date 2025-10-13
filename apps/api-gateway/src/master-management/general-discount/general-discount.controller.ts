import { Controller, Get, Post, Body, Param, Delete, Put, Query } from '@nestjs/common';
import { GeneralDiscountService } from './general-discount.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralDiscountDto, DeleteDiscountDto, ListDiscountDto, UpdateGeneralDiscountDto } from './dto/general-discount.dto';
import { DiscountValue } from './interface/general-discount.interface';

@Controller("reference")
export class GeneralDiscountController {
  constructor(private readonly generalDiscountService: GeneralDiscountService) { }

  // Create General Discount
  @Post("general/discount")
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



  // Get Discount by ID
  @Get("general/discount/:id")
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
  @Get("general/discount")
  @ApiOperation({ summary: "General Discount with pagination" })
  @ApiResponse({
    status: 200,
    description: "General Discount retrieved successfully",
    type: BaseResponse<{ items: DiscountValue[]; total: number }>,
  })

  async listGeneralDiscount(
    @Query() query: ListDiscountDto): Promise<BaseResponse<any>> {
const {
    page,
    limit,
    sortBy ,
    sortOrder ,
    dropdown = false,
    ...filters
  } = query;    
    const result = await this.generalDiscountService.listGeneralDiscount({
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
      "General Discount retrieved successfully"
    );
  }

  // Update General Discount
  @Put("general/discount/:id")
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
  @Post("general/discount-delete")
  @ApiOperation({ summary: "Delete a Discount  by ID" })
  @ApiResponse({
    status: 200,
    description: "General Discount  deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteGeneralDiscount(
     @Body() dto: DeleteDiscountDto
  ): Promise<BaseResponse<null>> {
    await this.generalDiscountService.deleteGeneralDiscount(dto);
    return ResponseFactory.success(null, "Deleted successfully");
  }


}
