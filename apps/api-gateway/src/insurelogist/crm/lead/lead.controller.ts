import { Controller, Get, Post, Body, Patch, Param, Req, Query, Put, UseGuards } from '@nestjs/common';
import { LeadService } from './lead.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateLeadDto, ListLeadRequestDto, UpdateLeadDto } from './dto/lead.dto';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import type { Request as ExpressRequest } from 'express';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { JwtTokenGuard } from '../../../auth/guards/jwt-auth.guard';

@Controller('insurelogist')
export class LeadController {
  constructor(private readonly leadService: LeadService) { }
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
  @Post("crm/lead")
  @ApiOperation({ summary: "Create a new  Store" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.LEAD.CREATE_SUCCESS,
    type: BaseResponse,
  })
  async createLead(
    @Body() dto: CreateLeadDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const token = req.headers['authorization'];
    const lead = await this.leadService.CreateLead({
      ...dto,
      authToken: token,
      meta
    }); return ResponseFactory.created(lead, ResponseMessages.LEAD.CREATE_SUCCESS);
  }

 @Post("crm/lead-new")
  @ApiOperation({ summary: "Create a new  Store" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.LEAD.CREATE_SUCCESS,
    type: BaseResponse,
  })
  async createLeadNew(
    @Body() dto: CreateLeadDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const lead = await this.leadService.CreateLeadNew({
      ...dto,
      meta
    }); return ResponseFactory.created(lead, ResponseMessages.LEAD.CREATE_SUCCESS);
  }

@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
  @Get("crm/lead/:id")
  @ApiOperation({ summary: "Get a  Lead by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.LEAD.FETCH_SUCCESS,
    type: BaseResponse<any>,
  })
  @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
  async getLead(
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const lead = await this.leadService.getLead(id,meta);
    return ResponseFactory.success(lead, ResponseMessages.LEAD.FETCH_SUCCESS);
  }
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
  @Get("crm/lead")
  @ApiOperation({ summary: "List Lead with pagination" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.LEAD.FETCH_SUCCESS,
    type: BaseResponse<{ items: any[]; total: number }>,
  })


  async listLead(@Query() query: ListLeadRequestDto,
@Req() req: ExpressRequest) {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;
    const meta = extractMeta(req);

    const result = await this.leadService.listLead({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    },meta);
    const {
      items = [],
      total = 0,
      currentPage = Number(page),
    } = result;
    const totalPages = Math.ceil(total / Number(limit));

    return ResponseFactory.success(
      {
        items: result.items,
        total: result.total,
        page: result.currentPage,
        limit,
        totalPages,
      },
      ResponseMessages.LEAD.FETCH_SUCCESS
    );
  }






@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
  @Put("crm/lead/:id")
  @ApiOperation({ summary: "Update a  Lead by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.LEAD.UPDATE_SUCCESS,
    type: BaseResponse
  })
  async updateLead(
    @Param("id") id: string,
    @Body() dto: UpdateLeadDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse> {
    const meta = extractMeta(req);
    const token = req.headers['authorization'];

    const updated = await this.leadService.UpdateLead(id, {
      ...dto,
      authToken: token,
      meta
    }); return ResponseFactory.success(updated, ResponseMessages.LEAD.UPDATE_SUCCESS);
  }

@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
  @Post("crm/lead-delete")
  @ApiOperation({ summary: "Delete a  Lead by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.LEAD.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteLead(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);

    await this.leadService.DeleteLead(dto);
    return ResponseFactory.success(null, ResponseMessages.LEAD.DELETE_SUCCESS);
  }

}
