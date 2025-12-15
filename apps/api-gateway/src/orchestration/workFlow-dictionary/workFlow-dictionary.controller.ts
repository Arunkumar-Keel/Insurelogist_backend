import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';

import {
  CreateWorkflowDictionaryDto,
  DeleteWorkFlowDictionary,
  UpdateWorkflowDictionaryDto,
  WorkflowDictionaryFilterDto,
} from './dto/workFlow-dictionary.dto';
import { WorkflowDictionaryService } from './workFlow-dictionary.service';

@ApiTags('WorkFlow Dictionary')
@Controller('orchestration')
export class WorkflowDictionaryController {
  constructor(
    private readonly workflowDictionaryService: WorkflowDictionaryService,
  ) {}

  @Post('work-flow-dictionary')
  @ApiOperation({ summary: 'Create a new workflow dictionary record' })
  @ApiResponse({
    status: 201,
    description: 'Workflow dictionary created successfully',
    type: BaseResponse<CreateWorkflowDictionaryDto>,
  })
  async createWorkFlowDictionary(
    @Body() dto: CreateWorkflowDictionaryDto,
  ): Promise<BaseResponse<any>> {
    const data = await this.workflowDictionaryService.createWorkflowDictionary(dto);
    const response = ResponseFactory.created(
      data,
      'Workflow dictionary created successfully',
    );
    return response;
  }

  @Get('work-flow-dictionary/:id')
  @ApiOperation({ summary: 'Get workflow dictionary by ID' })
  @ApiResponse({
    status: 200,
    description: 'Workflow dictionary retrieved successfully',
    type: BaseResponse<CreateWorkflowDictionaryDto>,
  })
  async getWorkFlowDictionary(
    @Param('id') id: string,
  ): Promise<BaseResponse<any>> {
    const data = await this.workflowDictionaryService.getWorkflowDictionary(id);
    const response = ResponseFactory.success(
      data,
      'Workflow dictionary retrieved successfully',
    );
    return response;
  }

  @Put('work-flow-dictionary/:id')
  @ApiOperation({ summary: 'Update workflow dictionary by ID' })
  @ApiResponse({
    status: 200,
    description: 'Workflow dictionary updated successfully',
    type: BaseResponse<UpdateWorkflowDictionaryDto>,
  })
  async updateWorkFlowDictionary(
    @Param('id') id: string,
    @Body() dto: UpdateWorkflowDictionaryDto,
  ): Promise<BaseResponse<any>> {
    const data = await this.workflowDictionaryService.updateWorkflowDictionary({
      ...dto,
      id,
    });
    const response = ResponseFactory.success(
      data,
      'Workflow dictionary updated successfully',
    );
    return response;
  }

  @Get('work-flow-dictionary')
  @ApiOperation({ summary: 'List workflow dictionaries with pagination and filters' })
  @ApiResponse({
    status: 200,
    description: 'Workflow dictionaries retrieved successfully',
    type: BaseResponse,
  })
  async listWorkFlowDictionary(
    @Query() query: WorkflowDictionaryFilterDto,
  ): Promise<BaseResponse<any>> {
    let {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;



    const result = await this.workflowDictionaryService.listWorkflowDictionaries({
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
      totalPages = 0
    } = result;

    const response = ResponseFactory.success(
      { items, total, page: currentPage, limit: responseLimit, totalPages },
      'Workflow dictionaries retrieved successfully',
    );
    return response;
  }

  @Post('work-flow-dictionary/delete')
  @ApiOperation({ summary: 'Delete workflow dictionaries by IDs (soft delete)' })
  @ApiResponse({
    status: 200,
    description: 'Workflow dictionaries deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteWorkFlowDictionary(
    @Body() dto: DeleteWorkFlowDictionary,
  ): Promise<BaseResponse<any>> {
    const result = await this.workflowDictionaryService.deleteWorkflowDictionaries(
      dto,
    );
    const response = ResponseFactory.success(
      result,
      'Workflow dictionaries deleted successfully',
    );
    return response;
  }
}