import { Controller, Get, Post, Body, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { WorkflowBindingService } from './workflow-binding.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { WorkflowBinding } from './interface/workflow-binding.interface';
import { CreateWorkflowBindingDto, ListWorkflowBindingDto, UpdateWorkflowBindingDto } from './dto/workflow-binding.dto';
import { DeleteDto, PaginationDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller('orchestration')
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class WorkflowBindingController {
  constructor(private readonly workflowBindingService: WorkflowBindingService) { }
  @Post("workflow-binding")
  @ApiOperation({ summary: "Create a new workflow binding" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.WORKFLOW_BINDING.CREATE_SUCCESS,
    type: BaseResponse<WorkflowBinding>,
  })
  async createWorkflowBinding(
    @Body() dto: CreateWorkflowBindingDto,
    @Req() req: ExpressRequest,

  ): Promise<BaseResponse<WorkflowBinding>> {
    const meta = extractMeta(req);
    const workflow = await this.workflowBindingService.createWorkflowBinding(dto, meta);
    const parsedResponse = {
      ...workflow,
      bindingConfig:
        typeof workflow.bindingConfig === "string" ? JSON.parse(workflow.bindingConfig) : workflow.bindingConfig,

    };
    return ResponseFactory.created(parsedResponse, ResponseMessages.WORKFLOW_BINDING.CREATE_SUCCESS);
  }


  @Get("workflow-binding/:id")
  @ApiOperation({ summary: "Get a workflow binding by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.WORKFLOW_BINDING.FETCH_SUCCESS,
    type: BaseResponse<WorkflowBinding>,
  })
  async getWorkflowBinding(
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<WorkflowBinding>> {
    const meta = extractMeta(req);
    const keyValue = await this.workflowBindingService.getWorkflowBinding(id, meta) as any;
    return ResponseFactory.success({
      ...keyValue,
      bindingConfig: keyValue.bindingConfig ? JSON.parse(keyValue.bindingConfig) : {},
    }, ResponseMessages.WORKFLOW_BINDING.FETCH_SUCCESS);
  }
  @Put("workflow-binding/:id")
  @ApiOperation({ summary: "Update a workflow binding by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.WORKFLOW_BINDING.UPDATE_SUCCESS,
    type: BaseResponse<WorkflowBinding>,
  })
  async updateWorkflowBinding(
    @Param("id") id: string,
    @Body() dto: UpdateWorkflowBindingDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<WorkflowBinding>> {
    const meta = extractMeta(req);

    const workflow = await this.workflowBindingService.updateWorkflowBinding({ ...dto, id }, meta);

    const parsedResponse = {
      ...workflow,
      bindingConfig:
        typeof workflow.bindingConfig === "string" ? JSON.parse(workflow.bindingConfig) : workflow.bindingConfig,

    };
    return ResponseFactory.success(parsedResponse, ResponseMessages.WORKFLOW_BINDING.UPDATE_SUCCESS);
  }

  @Post("workflow-binding-delete")
  @ApiOperation({ summary: "Delete a workflow binding by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.WORKFLOW_BINDING.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteWorkflowBinding(@Body() dto: DeleteDto, @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);

    await this.workflowBindingService.deleteWorkflowBinding(dto, meta);

    return ResponseFactory.success(null, ResponseMessages.WORKFLOW_BINDING.DELETE_SUCCESS);
  }

  @Get("workflow-binding")
  @ApiOperation({ summary: "List workflow binding with filters, pagination and sort" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.WORKFLOW_BINDING.FETCH_SUCCESS,
    type: BaseResponse<{ items: WorkflowBinding[]; total: number }>,
  })
  async listWorkflowBinding(
    @Query() query: ListWorkflowBindingDto
  ): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    const result = await this.workflowBindingService.listWorkflowBinding({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });
    const parsedItems = result.items.map((item: any) => ({
      ...item,
      bindingConfig:
        typeof item.bindingConfig === 'string'
          ? JSON.parse(item.bindingConfig)
          : item.bindingConfig,

    }));
    const { items = [], total = 0, currentPage = page, limit: responseLimit = limit, totalPages = 0 } = result;
    return ResponseFactory.success(
      { items: parsedItems, total, page: currentPage, limit: responseLimit, totalPages },

      ResponseMessages.WORKFLOW_BINDING.FETCH_SUCCESS
    );
  }

  @Get("binding-types/:bindingTypeId/bindings")
  @ApiOperation({ summary: "Get workflow binding data by type with pagination" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.WORKFLOW_BINDING.FETCH_SUCCESS,
    type: BaseResponse<any>,
  })
  async getWorkflowBindingData(
    @Param("bindingTypeId") bindingTypeId: string,
    @Query() query: PaginationDto
  ): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
    } = query;
    const result = await this.workflowBindingService.getWorkflowBindingData(bindingTypeId, {
      page: Number(page),
      limit: Number(limit),
      sortBy,
      sortOrder,
      dropdown,
    });

    return ResponseFactory.success(result, ResponseMessages.WORKFLOW_BINDING.FETCH_SUCCESS);
  }

}
