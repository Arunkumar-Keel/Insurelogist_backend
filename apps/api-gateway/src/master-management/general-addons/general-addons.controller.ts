import { Controller, Get, Post, Body, Param, Delete, Put } from '@nestjs/common';
import { GeneralAddonsService } from './general-addons.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateAddonsDto, ListAddonsDto, SearchAddonsDto, UpdateAddonsDto } from './dto/general-addon.dto';
import { GeneralAddonsValue } from './interface/general-addons.interface';

@Controller('general-addons')
export class GeneralAddonsController {
  constructor(private readonly generalAddonsService: GeneralAddonsService) {}

   // Create General Addons
  @Post("motor/general-addons")
  @ApiOperation({ summary: "Create a  Addons" })
  @ApiResponse({
    status: 201,
    description: "General Addons created successfully",
    type: BaseResponse<GeneralAddonsValue>,
  })
  async CreateGeneralAddons(
    @Body() dto: CreateAddonsDto
  ): Promise<BaseResponse<GeneralAddonsValue>> {
    const addons = await this.generalAddonsService.CreateGeneralAddons(dto);
    return ResponseFactory.created(addons, "General Addons created successfully");
  }

  // List all General Addons (without pagination)
  @Get("motor/general-addons-list-all")
  @ApiOperation({ summary: "List all General Addons" })
  @ApiResponse({
    status: 200,
    description: "General Addons retrieved successfully",
    type: BaseResponse<GeneralAddonsValue[]>,
  })
  async ListGeneralAddonsAll(): Promise<BaseResponse<GeneralAddonsValue[]>> {
    const list = await this.generalAddonsService.ListGeneralAddonsAll();
    return ResponseFactory.success(list, "General Addons retrieved successfully");
  }

  // Get Addons by ID
  @Get("motor/general-addons/:id")
  @ApiOperation({ summary: "Get a General Addons by ID" })
  @ApiResponse({
    status: 200,
    description: "General Addons retrieved successfully",
    type: BaseResponse<GeneralAddonsValue>,
  })
  async GetGeneralAddons(
    @Param("id") id: string
  ): Promise<BaseResponse<GeneralAddonsValue>> {
    const addon = await this.generalAddonsService.GetGeneralAddons(id);
    return ResponseFactory.success(addon, "General Addons  Master successfully");
  }

  // List General Addons with pagination
  @Post("motor/general-addons-list")
  @ApiOperation({ summary: "General Addons with pagination" })
  @ApiResponse({
    status: 200,
    description: "General Addons retrieved successfully",
    type: BaseResponse<{ items: GeneralAddonsValue[]; total: number }>,
  })

  async listGeneralAddons(
    @Body() dto: ListAddonsDto
  ): Promise<BaseResponse<{ items: GeneralAddonsValue[]; total: number }>> {
    const { page, limit } = dto;
    const result = await this.generalAddonsService.listGeneralAddons(page, limit);
    return ResponseFactory.success(result, "General Addons retrieved successfully");
  }

  // Update General Addons
  @Put("motor/general-addons-update/:id")
  @ApiOperation({ summary: "Update a Addons by ID" })
  @ApiResponse({
    status: 200,
    description: "Addons updated successfully",
    type: BaseResponse<GeneralAddonsValue>,
  })
  async updateGeneralAddons(
    @Param("id") id: string,
    @Body() dto: UpdateAddonsDto
  ): Promise<BaseResponse<GeneralAddonsValue>> {
    const updated = await this.generalAddonsService.updateGeneralAddons({ ...dto, id });
    return ResponseFactory.success(updated, "Addons  updated successfully");
  }

  // Delete General  Addons
  @Delete("motor/general-addons-master/:id")
  @ApiOperation({ summary: "Delete a Addons  by ID" })
  @ApiResponse({
    status: 200,
    description: "General Addons  deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteGeneralAddons(
    @Param("id") id: string
  ): Promise<BaseResponse<null>> {
    await this.generalAddonsService.deleteGeneralAddons(id);
    return ResponseFactory.success(null, "General Addons deleted successfully");
  }
  // Addons Search
  @Post("motor/general-addons-search")
  @ApiOperation({ summary: "Create a General Addons Search" })
  @ApiResponse({
    status: 201,
    description: "General Addons Search retrieved successfully",
    type: BaseResponse<GeneralAddonsValue>,
  })
  async GeneralAddonsSearch(
    @Body() searchDto: SearchAddonsDto,
  ): Promise<BaseResponse<{ items: SearchAddonsDto[]; total: number }>> {

    const result = await this.generalAddonsService.GeneralAddonsSearch(searchDto);
    return ResponseFactory.success(result, 'General Addons results retrieved successfully');
  }

}


