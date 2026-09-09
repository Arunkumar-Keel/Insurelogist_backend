import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  UploadedFile,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { FileInterceptor } from "@nestjs/platform-express";
import type { Request as ExpressRequest } from "express";

import { LeadService } from "./lead.service";
import {
  CreateLeadDto,
  UpdateLeadDto,
  ListLeadRequestDto,
} from "./dto/lead.dto";
import { DeleteDto } from "@app/shared/dtos/pagination.dto";
import { BaseResponse, ResponseFactory } from "@app/shared";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { extractMeta } from "@app/shared/utils/request-meta.util";
import { JwtTokenGuard } from "../../../auth/guards/jwt-auth.guard";

@ApiTags("CRM – Leads")
@ApiBearerAuth("access-token")
@UseGuards(JwtTokenGuard)
@Controller("insurelogist/crm/lead")
export class LeadController {
  constructor(private readonly leadService: LeadService) {}

  // ── Create ───────────────────────────────────────────────────────────────
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Create a new lead",
    description:
      "Creates a lead along with contacts and optional addresses. " +
      "The contacts array must include at least one MOBILE and one EMAIL entry.",
  })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.LEAD.CREATE_SUCCESS,
    type: BaseResponse,
  })
  @ApiResponse({ status: 400, description: "Validation error" })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  async createLead(
    @Body() dto: CreateLeadDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const token = req.headers["authorization"];
    const lead = await this.leadService.CreateLead({
      ...dto,
      authToken: token,
      meta,
    });
    return ResponseFactory.created(lead, ResponseMessages.LEAD.CREATE_SUCCESS);
  }

  // ── Journey History ───────────────────────────────────────────────────────
  @Get("journey-history")
  @ApiOperation({
    summary: "Get journey history grouped by entityId and userId",
    description:
      "Aggregates workflow execution steps (quotes, proposals, payments) with domain transactions " +
      "(proposal_transactions, refId, payment_transactions) and lead customer profile.",
  })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.LEAD.FETCH_SUCCESS,
    type: BaseResponse,
  })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  async listJourneyHistory(
    @Query() query: any,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const userId = query.userId || meta?.createdBy || meta?.user?.id;
    const result = await this.leadService.listJourneyHistory(
      {
        ...query,
        userId:
          query.userId !== undefined
            ? query.userId
            : meta?.user?.role === "Admin"
              ? undefined
              : userId,
      },
      meta,
    );
    return ResponseFactory.success(result, ResponseMessages.LEAD.FETCH_SUCCESS);
  }

  // ── Get by ID ────────────────────────────────────────────────────────────
  @Get(":id")
  @ApiOperation({ summary: "Get a lead by ID" })
  @ApiParam({ name: "id", description: "Lead UUID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.LEAD.FETCH_SUCCESS,
    type: BaseResponse,
  })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  @ApiResponse({ status: 404, description: "Lead not found" })
  async getLead(
    @Param("id") id: string,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const lead = await this.leadService.getLead(id, meta);
    return ResponseFactory.success(lead, ResponseMessages.LEAD.FETCH_SUCCESS);
  }

  // ── List ─────────────────────────────────────────────────────────────────
  @Get()
  @ApiOperation({
    summary: "List leads with filtering & pagination",
    description:
      "Supports pagination (`page`, `limit`), sorting (`sortBy`, `sortOrder`), " +
      "free-text search (`searchTerm`), and various lead-specific filters. " +
      "Pass `dropdown=true` to receive only id/firstName/lastName.",
  })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.LEAD.FETCH_SUCCESS,
    type: BaseResponse,
  })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  async listLead(
    @Query() query: ListLeadRequestDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;
    const meta = extractMeta(req);

    const result = await this.leadService.listLead(
      {
        page: Number(page) || 1,
        limit: Number(limit) || 10,
        filters,
        sortBy,
        sortOrder,
        dropdown,
      },
      meta,
    );

    const totalPages = limit ? Math.ceil(result.total / Number(limit)) : 1;

    return ResponseFactory.success(
      {
        items: result.items,
        total: result.total,
        page: result.currentPage,
        limit: Number(limit) || 10,
        totalPages,
      },
      ResponseMessages.LEAD.FETCH_SUCCESS,
    );
  }

  @Get("telecallers/:clusterLeadId")
  @ApiOperation({
    summary: "Get telecallers for a cluster lead",
    description:
      "Fetches the list of telecallers associated with a cluster manager employee ID.",
  })
  @ApiParam({ name: "clusterLeadId", description: "Cluster Lead Employee ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.LEAD.TELECALLERS_FETCH_SUCCESS,
    type: BaseResponse,
  })
  async getTelecallers(
    @Param("clusterLeadId") clusterLeadId: string,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const result = await this.leadService.getTelecallersDropdown(
      clusterLeadId,
      undefined,
      meta,
    );
    if (!result?.success) {
      throw ResponseFactory.badRequest(
        result?.message || "Telecallers not found for this cluster",
      );
    }
    return ResponseFactory.success(
      result.data,
      ResponseMessages.LEAD.TELECALLERS_FETCH_SUCCESS,
    );
  }

  // ── Update ───────────────────────────────────────────────────────────────
  @Put(":id")
  @ApiOperation({
    summary: "Update a lead by ID",
    description:
      "Partial update – only supplied fields are modified. " +
      "Certain status transitions enforce extra required fields " +
      "(e.g., CONVERTED requires policyNumber, CALL_BACK requires nextFollowUp).",
  })
  @ApiParam({ name: "id", description: "Lead UUID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.LEAD.UPDATE_SUCCESS,
    type: BaseResponse,
  })
  @ApiResponse({ status: 400, description: "Validation / business rule error" })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  @ApiResponse({ status: 404, description: "Lead not found" })
  async updateLead(
    @Param("id") id: string,
    @Body() dto: UpdateLeadDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const token = req.headers["authorization"];
    const updated = await this.leadService.UpdateLead(id, {
      ...dto,
      authToken: token,
      meta,
    });
    return ResponseFactory.success(
      updated,
      ResponseMessages.LEAD.UPDATE_SUCCESS,
    );
  }

  // ── Delete (soft) ────────────────────────────────────────────────────────
  @Post("delete")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Soft-delete one or more leads",
    description: "Accepts an array of lead IDs and marks them as deleted.",
  })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.LEAD.DELETE_SUCCESS,
    type: BaseResponse,
  })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  @ApiResponse({ status: 404, description: "One or more leads not found" })
  async deleteLead(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<null>> {
    await this.leadService.DeleteLead(dto);
    return ResponseFactory.success(null, ResponseMessages.LEAD.DELETE_SUCCESS);
  }

  // ── History ──────────────────────────────────────────────────────────────
  @Get(":id/history")
  @ApiOperation({ summary: "Get history for a specific lead" })
  @ApiParam({ name: "id", description: "Lead UUID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.LEAD.FETCH_SUCCESS,
    type: BaseResponse,
  })
  async getLeadHistory(
    @Param("id") id: string,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const history = await this.leadService.getLeadHistory(id, meta);
    return ResponseFactory.success(
      history,
      ResponseMessages.LEAD.FETCH_SUCCESS,
    );
  }

  @Get("history/all")
  @ApiOperation({ summary: "Get all lead history records" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.LEAD.FETCH_SUCCESS,
    type: BaseResponse,
  })
  async listLeadHistory(
    @Query() query: any,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const result = await this.leadService.listLeadHistory(query, meta);
    return ResponseFactory.success(result, ResponseMessages.LEAD.FETCH_SUCCESS);
  }
}
