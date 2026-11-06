import { Controller, Get, Post, Body, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { GeneralAddonsService } from './general-addons.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateAddonsDto, ListAddonsDto, SearchAddonsDto, UpdateAddonsDto } from './dto/general-addon.dto';
import { GeneralAddonsValue } from './interface/general-addons.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller("reference")

export class GeneralAddonsController {
  constructor(private readonly generalAddonsService: GeneralAddonsService) { }

  // Create General Addons
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/addons")
  @ApiOperation({ summary: "Create a  Addons" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.GENERAL_ADDON.CREATE_SUCCESS,
    type: BaseResponse<GeneralAddonsValue>,
  })
  async CreateGeneralAddons(
    @Body() dto: CreateAddonsDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<GeneralAddonsValue>> {
    const meta = extractMeta(req);
    const addons = await this.generalAddonsService.CreateGeneralAddons(dto, meta);
    return ResponseFactory.created(addons, ResponseMessages.GENERAL_ADDON.CREATE_SUCCESS);
  }



  // Get Addons by ID
 
  @Get("general/addons/:id")
  @ApiOperation({ summary: "Get a General Addons by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_ADDON.FETCH_SUCCESS,
    type: BaseResponse<GeneralAddonsValue>,
  })
  async GetGeneralAddons(
    @Param("id") id: string,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<GeneralAddonsValue>> {
    const meta = extractMeta(req);
    const addon = await this.generalAddonsService.GetGeneralAddons(id, meta);
    return ResponseFactory.success(addon, ResponseMessages.GENERAL_ADDON.FETCH_SUCCESS);
  }

  // List General Addons with pagination
  @Get("general/addons")
  @ApiOperation({ summary: "General Addons with pagination" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_ADDON.FETCH_SUCCESS,
    type: BaseResponse<{ items: GeneralAddonsValue[]; total: number }>,
  })

  async listGeneralAddons(
    @Query() query: ListAddonsDto): Promise<BaseResponse<any>> {
    const { page,
      limit,
      sortBy = 'sortOrder',
      sortOrder = 'asc',
      dropdown = false,
      ...filters } = query;

      
    const result = await this.generalAddonsService.listGeneralAddons({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
      
    });

    const { items = [], total = 0, currentPage = Number(page) } = result;

    const parsedItems = items.map((item: any) => {
      let conf = item?.config;
      if (typeof conf === 'string') {
        try {
          conf = JSON.parse(conf);
          item.config = conf;
        } catch (e) {}
      }
      item.fieldType = item?.fieldType ?? conf?.fieldType ?? conf?.inputType ?? 'checkbox';
      if (conf?.options) {
        item.options = conf.options;
      }
      return item;
    });

    const parsedLimit = Number(limit) || 0;
    const totalPages = Math.ceil(total / parsedLimit);
    return ResponseFactory.success(
      { items: parsedItems, total, page: currentPage, limit: parsedLimit, totalPages },
      ResponseMessages.GENERAL_ADDON.FETCH_SUCCESS
    );
  }

  // Update General Addons
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Put("general/addons/:id")
  @ApiOperation({ summary: "Update a Addons by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_ADDON.UPDATE_SUCCESS,
    type: BaseResponse<GeneralAddonsValue>,
  })
  async updateGeneralAddons(
    @Param("id") id: string,
    @Body() dto: UpdateAddonsDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<GeneralAddonsValue>> {
    const meta = extractMeta(req);
    const updated = await this.generalAddonsService.updateGeneralAddons({ ...dto, id }, meta);
    return ResponseFactory.success(updated, ResponseMessages.GENERAL_ADDON.UPDATE_SUCCESS);
  }

  // Delete General  Addons
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/addons-delete")
  @ApiOperation({ summary: "Delete a Addons  by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_ADDON.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteGeneralAddons(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.generalAddonsService.deleteGeneralAddons(dto, meta);
    return ResponseFactory.success(null, ResponseMessages.GENERAL_ADDON.DELETE_SUCCESS);
  }
  // Addons Search
  @Post("general/addons-search")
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


