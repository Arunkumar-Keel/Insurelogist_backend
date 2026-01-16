import { Controller, Get, Post, Body, Param, Req, Query, Put, UseGuards } from '@nestjs/common';
import { WorkflowStepFieldMappingService } from './workflow-step-field-mapping.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { WorkflowStepFieldMapping } from './interface/workflow-step-field-mapping.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { CreateWorkflowStepFieldMappingDto, ListWorkflowStepFieldMappingDto, UpdateWorkflowStepFieldMappingDto } from './dto/workflow-step-field-mapping.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller('orchestration')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class WorkflowStepFieldMappingController {
  constructor(private readonly workflowStepFieldMappingService: WorkflowStepFieldMappingService) {}
   @Post("worflow-step-field-mapping")
    @ApiOperation({ summary: "Create a Workflow Field Mapping" })
    @ApiResponse({
      status: 201,
      description: ResponseMessages.WORKFLOW_STEP_FIELD_MAPPING.CREATE_SUCCESS,
      type: BaseResponse<WorkflowStepFieldMapping>,
    })
    async createWorkflowStepFieldMapping(
      @Body() dto: CreateWorkflowStepFieldMappingDto,
      @Req() req: ExpressRequest,
    ): Promise<BaseResponse<WorkflowStepFieldMapping>> {
       const meta = extractMeta(req);
      const workflow = await this.workflowStepFieldMappingService.createWorkflowStepFieldMapping(dto,meta);
    const parsedResponse = {
      ...workflow,
      mappingConfig:
        typeof workflow.mappingConfig === "string" ? JSON.parse(workflow.mappingConfig) : workflow.mappingConfig,
     
    };
      return ResponseFactory.created(parsedResponse, ResponseMessages.WORKFLOW_STEP_FIELD_MAPPING.CREATE_SUCCESS);
    }
  
  
    @Get("worflow-step-field-mapping/:id")
    @ApiOperation({ summary: "Get a Workflow Step Field Mapping by ID" })
    @ApiResponse({
      status: 200,
      description: ResponseMessages.WORKFLOW_STEP_FIELD_MAPPING.FETCH_SUCCESS,
      type: BaseResponse<WorkflowStepFieldMapping>,
    })
    async getWorkflowStepFieldMapping(
      @Param("id") id: string,
      @Req() req: ExpressRequest

    ): Promise<BaseResponse<WorkflowStepFieldMapping>> {
      const meta = extractMeta(req);
      const keyValue = await this.workflowStepFieldMappingService.getWorkflowStepFieldMapping(id,meta) as any;
      return ResponseFactory.success({
        ...keyValue,
         mappingConfig: keyValue.mappingConfig ? JSON.parse(keyValue.mappingConfig) : {},

      }, ResponseMessages.WORKFLOW_STEP_FIELD_MAPPING.FETCH_SUCCESS);
    }
    @Put("worflow-step-field-mapping/:id")
    @ApiOperation({ summary: "Update a Workflow Step Field Mapping by ID" })
    @ApiResponse({
      status: 200,
      description: ResponseMessages.WORKFLOW_STEP_FIELD_MAPPING.UPDATE_SUCCESS,
      type: BaseResponse<WorkflowStepFieldMapping>,
    })
    async updateWorkflowStepFieldMapping(
      @Param("id") id: string,
      @Body() dto: UpdateWorkflowStepFieldMappingDto,
      @Req() req: ExpressRequest
    ): Promise<BaseResponse<WorkflowStepFieldMapping>> {
     const meta = extractMeta(req);
      const workflow = await this.workflowStepFieldMappingService.updateWorkflowStepFieldMapping({ ...dto, id },meta);
       const parsedResponse = {
      ...workflow,
      mappingConfig:
        typeof workflow.mappingConfig === "string" ? JSON.parse(workflow.mappingConfig) : workflow.mappingConfig,
     
    };
      return ResponseFactory.success(parsedResponse, ResponseMessages.WORKFLOW_STEP_FIELD_MAPPING.UPDATE_SUCCESS);
    }
  
    @Post("worflow-step-field-mapping-delete")
    @ApiOperation({ summary: "Delete a Workflow Step Field Mapping by ID" })
    @ApiResponse({
      status: 200,
      description: ResponseMessages.WORKFLOW_STEP_FIELD_MAPPING.DELETE_SUCCESS,
      type: BaseResponse<null>,
    })
    async deleteWorkflowStepFieldMapping(@Body() dto: DeleteDto,@Req() req: ExpressRequest
    ): Promise<BaseResponse<null>> {
      const meta = extractMeta(req);
      await this.workflowStepFieldMappingService.deleteWorkflowStepFieldMapping(dto,meta);
  
      return ResponseFactory.success(null, ResponseMessages.WORKFLOW_STEP_FIELD_MAPPING.DELETE_SUCCESS);
    }
  
    @Get("worflow-step-field-mapping")
    @ApiOperation({ summary: "List Workflow Step Field Mapping with filters, pagination and sort" })
    @ApiResponse({
      status: 200,
      description: ResponseMessages.WORKFLOW_STEP_FIELD_MAPPING.FETCH_SUCCESS,
      type: BaseResponse<{ items: WorkflowStepFieldMapping[]; total: number }>,
    })
    async listWorkflowStepFieldMapping(@Query() query: ListWorkflowStepFieldMappingDto) {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    const result = await this.workflowStepFieldMappingService.listWorkflowStepFieldMapping({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });
  const parsedItems = result.items.map((item: any) => ({
      ...item,
      mappingConfig:
        typeof item.mappingConfig === 'string'
          ? JSON.parse(item.mappingConfig)
          : item.mappingConfig,
     
    }));
    return ResponseFactory.success(
      {
        items: parsedItems,           
        total: result.total,
        page: result.currentPage,
        limit: result.limit,
        totalPages: result.totalPages,
      },
      ResponseMessages.WORKFLOW_STEP_FIELD_MAPPING.FETCH_SUCCESS,
    );
  }
}
