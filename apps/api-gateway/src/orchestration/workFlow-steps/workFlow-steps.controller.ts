import { Controller, Get, Post, Body, Param, Put, Query, UseGuards, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';

import {
  CreateWorkflowStepDto,
  UpdateWorkflowStepDto,
  DeleteWorkflowStepDto,
  WorkflowStepFilterDto,
} from './dto/workFlow-steps.dto';
import { WorkflowStepService } from './workFlow-steps.service';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller('reference/orchestration')
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class WorkflowStepController {
  constructor(
    private readonly workflowStepService: WorkflowStepService,
  ) { }

  @Post('work-flow-steps')
  @ApiOperation({ summary: 'Create a new workflow step' })
  @ApiResponse({
    status: 201,
    description: 'Workflow step created successfully',
    type: BaseResponse<CreateWorkflowStepDto>,
  })
  async createWorkFlowStep(
    @Body() dto: CreateWorkflowStepDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const data = await this.workflowStepService.createWorkflowStep(dto, meta);
    const parsedResponse = {
      ...data,
      config: typeof data.config === "string"
        ? JSON.parse(JSON.parse(data.config))
        : data.config

    };

    const response = ResponseFactory.created(
      parsedResponse,
      'Workflow step created successfully',
    );
    return response;

  }

  @Get('work-flow-steps/:id')
  @ApiOperation({ summary: 'Get workflow step by ID' })
  @ApiResponse({
    status: 200,
    description: 'Workflow step retrieved successfully',
    type: BaseResponse<CreateWorkflowStepDto>,
  })
  async getWorkFlowStep(
    @Param('id') id: string,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const data = await this.workflowStepService.getWorkflowStep(id, meta);
    const response = ResponseFactory.success({
      ...data,
      config: data.config ? JSON.parse(data.config) : {},
    }, 'Workflow step retrieved successfully',
    );
    return response;
  }

  @Put('work-flow-steps/:id')
  @ApiOperation({ summary: 'Update workflow step by ID' })
  @ApiResponse({
    status: 200,
    description: 'Workflow step updated successfully',
    type: BaseResponse<UpdateWorkflowStepDto>,
  })
  async updateWorkFlowStep(
    @Param('id') id: string,
    @Body() dto: UpdateWorkflowStepDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const data = await this.workflowStepService.updateWorkflowStep({
      ...dto,
      id,
    }, meta);
    const parsedResponse = {
      ...data,
      config: typeof data.config === "string"
        ? JSON.parse(JSON.parse(data.config))
        : data.config

    };
    const response = ResponseFactory.success(
      parsedResponse,
      'Workflow step updated successfully',
    );
    return response;
  }

  @Get('work-flow-steps')
  @ApiOperation({ summary: 'List workflow steps with pagination and filters' })
  @ApiResponse({
    status: 200,
    description: 'Workflow steps retrieved successfully',
    type: BaseResponse,
  })
  @Get('work-flow-steps')
  async listWorkFlowSteps(
    @Query() query: WorkflowStepFilterDto,
  ): Promise<BaseResponse<any>> {

    let {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    const result = await this.workflowStepService.listWorkflowSteps({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });

    const {
      items = [],
      total = 0,
      currentPage = page,
      limit: responseLimit = limit,
      totalPages = 0,
    } = result;

    const parsedItems = items.map(item => ({
      ...item,
      config: (() => { let v = item.config; while (typeof v === 'string') v = JSON.parse(v); return v; })(),
    }));


    return ResponseFactory.success(
      {
        items: parsedItems,
        total,
        page: currentPage,
        limit: responseLimit,
        totalPages,
      },
      'Workflow steps retrieved successfully',
    );
  }


  @Post('work-flow-steps/delete')
  @ApiOperation({ summary: 'Delete workflow steps by IDs (soft delete)' })
  @ApiResponse({
    status: 200,
    description: 'Workflow steps deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteWorkFlowSteps(
    @Body() dto: DeleteWorkflowStepDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const result = await this.workflowStepService.deleteWorkflowSteps(dto, meta);
    const response = ResponseFactory.success(
      result,
      'Workflow steps deleted successfully',
    );
    return response;
  }

  @Get('work-flow-steps/dictionary/:workflowDictionaryId')
  @ApiOperation({ summary: 'Get all steps for a workflow dictionary' })
  @ApiResponse({
    status: 200,
    description: 'Workflow steps retrieved successfully',
    type: BaseResponse,
  })
  // async getWorkFlowStepsByDictionary(
  //   @Param('workflowDictionaryId') workflowDictionaryId: string,
  //   @Query('page') page: number = 1,
  //   @Query('limit') limit: number = 10,
  // ): Promise<BaseResponse<any>> {
  //   const result = await this.workflowStepService.listWorkflowSteps({
  //     workflowDictionaryId,
  //     page,
  //     limit,
  //   });

  //   const responseData = {
  //     workflow_steps: result.workflow_steps,
  //     total_count: result.total_count,
  //     page: result.page,
  //     limit,
  //     page_size: result.page_size,
  //   };

  //   const response = ResponseFactory.success(
  //     responseData,
  //     'Workflow steps retrieved successfully',
  //   );
  //   return response;
  // }

  @Get('work-flow-steps/type/:stepType')
  @ApiOperation({ summary: 'Get all steps by type' })
  @ApiResponse({
    status: 200,
    description: 'Workflow steps retrieved successfully',
    type: BaseResponse,
  })
  async getWorkFlowStepsByType(
    @Param('stepType') stepType: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ): Promise<BaseResponse<any>> {
    const result = await this.workflowStepService.listWorkflowSteps({
      filters: {
        stepTypeId: stepType,
      }, page,
      limit,
    });

    const responseData = {
      workflow_steps: result.items,
      total_count: result.total,
      page: result.currentPage,
      limit,
      page_size: result.totalPages,
    };

    const response = ResponseFactory.success(
      responseData,
      'Workflow steps retrieved successfully',
    );
    return response;
  }
}