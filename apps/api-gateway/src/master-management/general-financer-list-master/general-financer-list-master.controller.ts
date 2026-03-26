import { Controller, Get, Post, Body, Param, Put, Query, Req, UseInterceptors, UploadedFile, UseGuards } from '@nestjs/common';
import { GeneralFinancerListMasterService } from './general-financer-list-master.service';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { GeneralFinancerList } from './interface/general-financer-list-master.interface';
import { CreateGeneralFinancerListDto, ListGeneralFinancerListDto, SearchGeneralFinancerListDto, UpdateGeneralFinancerListDto } from './dto/general-financer-list-master.dto';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller("reference")

export class GeneralFinancerListMasterController {
  constructor(private readonly generalFinancerListMasterService: GeneralFinancerListMasterService) { }


  // Create General Financer
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/financer-list-master")
  @ApiOperation({ summary: "Create a  General Financer List Master" })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('logo'))
  @ApiResponse({
    status: 201,
    description: ResponseMessages.GENERALFINANCERLISTMASTER.CREATE_SUCCESS,
    type: BaseResponse<GeneralFinancerList>,
  })
  async CreateGeneralFinancerListMaster(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreateGeneralFinancerListDto,
    @Req() req: ExpressRequest,

  ): Promise<BaseResponse<GeneralFinancerList>> {
    const meta = extractMeta(req);
    const financer = await this.generalFinancerListMasterService.CreateGeneralFinancerListMaster(dto, file, meta);
    return ResponseFactory.created(financer, ResponseMessages.GENERALFINANCERLISTMASTER.CREATE_SUCCESS);
  }



  // Get Financer List Master by ID
 
  @Get("general/financer-list-master/:id")
  @ApiOperation({ summary: "Get a General Financer List Master by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERALFINANCERLISTMASTER.FETCH_SUCCESS,
    type: BaseResponse<GeneralFinancerList>,
  })
  async GetGeneralFinancerListMaster(
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<GeneralFinancerList>> {
    const meta = extractMeta(req);
    const financer = await this.generalFinancerListMasterService.GetGeneralFinancerListMaster(id, meta);

    return ResponseFactory.success(financer, ResponseMessages.GENERALFINANCERLISTMASTER.FETCH_SUCCESS);
  }

  // List General Financer List Master with pagination

  @Get("general/financer-list-master")
  @ApiOperation({ summary: "General Financer List Master with pagination" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERALFINANCERLISTMASTER.FETCH_SUCCESS,
    type: BaseResponse<{ items: GeneralFinancerList[]; total: number }>,
  })

  async listGeneralFinancerListMaster(
    @Query() query: ListGeneralFinancerListDto): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;
    const result = await this.generalFinancerListMasterService.listGeneralFinancerListMaster({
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
      ResponseMessages.GENERALFINANCERLISTMASTER.FETCH_SUCCESS
    );
  }


  // Update General Financer List Master
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Put("general/financer-list-master/:id")
  @ApiOperation({ summary: "Update a Financer List Master by ID" })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('logo'))
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERALFINANCERLISTMASTER.UPDATE_SUCCESS,
    type: BaseResponse<GeneralFinancerList>,
  })
  async updateGeneralFinancerListMaster(
    @Param("id") id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UpdateGeneralFinancerListDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<GeneralFinancerList>> {
    const meta = extractMeta(req);
    const updated = await this.generalFinancerListMasterService.updateGeneralFinancerListMaster(id, dto, file, meta);
    return ResponseFactory.success(updated, ResponseMessages.GENERALFINANCERLISTMASTER.UPDATE_SUCCESS);
  }

  // Delete General  Finacer List Master
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/financer-list-master-delete")
  @ApiOperation({ summary: "Delete a Financer List Master by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERALFINANCERLISTMASTER.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteGeneralFinancerListMaster(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.generalFinancerListMasterService.deleteGeneralFinancerListMaster(dto, meta);
    return ResponseFactory.success(null, ResponseMessages.GENERALFINANCERLISTMASTER.DELETE_SUCCESS);
  }
  // Financer List Master Search
  @Post("general/financer-list-master-search")
  @ApiOperation({ summary: "Create a General Financer List Master Search" })
  @ApiResponse({
    status: 201,
    description: "General Financer List Master Search retrieved successfully",
    type: BaseResponse<GeneralFinancerList>,
  })
  async GeneralFinancerListMasterSearch(
    @Body() searchDto: SearchGeneralFinancerListDto,
  ): Promise<BaseResponse<{ items: SearchGeneralFinancerListDto[]; total: number }>> {

    const result = await this.generalFinancerListMasterService.GeneralFinancerListMasterSearch(searchDto);
    return ResponseFactory.success(result, 'General Financer List Master results retrieved successfully');
  }

}
