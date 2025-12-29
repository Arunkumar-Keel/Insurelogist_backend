import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { StatusService } from './status.service';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { WorkflowCancel, WorkflowCompleteDto, WorkflowPauseDto, WorkflowResumeDto } from './dto/workflow-pause.dto';
import { status } from '@grpc/grpc-js/build/src';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
@Controller('orchestration')
export class StatusController {
  constructor(private readonly statusService: StatusService) { }


  @Get("workflows/:instanceId/status")
  @ApiOperation({ summary: "Get a Instance by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.STATUS.FETCH_SUCCESS,
    type: BaseResponse<any>,
  })
  async getStatus(
    @Param("instanceId") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const category = await this.statusService.getStatus(id, meta);
    return ResponseFactory.success(category, ResponseMessages.STATUS.FETCH_SUCCESS);
  }

  @ApiTags('CurrentStep')
  @Get("workflows/:instanceId/current-step")
  @ApiOperation({ summary: "Get a  Instance by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CURRENTSTEP.FETCH_SUCCESS,
    type: BaseResponse<any>,
  })
  async getCurrentStep(
    @Param("instanceId") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const step = await this.statusService.getCurrentStep(id, meta);
    return ResponseFactory.success({
      ...step,
      Step: step.Step
        ? {
          ...step.Step,
          inputData:
            typeof step.Step.inputData === 'string'
              ? JSON.parse(step.Step.inputData)
              : step.Step.inputData,
          config:
            typeof step.Step.config === 'string'
              ? JSON.parse(step.Step.config)
              : step.Step.config,
        }
        : null,
    }, ResponseMessages.CURRENTSTEP.FETCH_SUCCESS);
  }


  @Post("workflows/:instanceId/workflow-pause")
  @ApiOperation({ summary: "Get Workflow Pause By Id" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.CURRENTSTEP.WORKFLOW_PAUSE,
    type: BaseResponse<status>,
  })
  async createWorkflowPause(
    @Body() dto: WorkflowPauseDto,
    @Param('instanceId') id: string,
    @Req() req: ExpressRequest,

  ): Promise<BaseResponse<status>> {
    const meta = extractMeta(req);
    const workflow = await this.statusService.workflowPause(id, dto, meta);


    return ResponseFactory.created(workflow, ResponseMessages.CURRENTSTEP.WORKFLOW_PAUSE);
  }

   @Post("workflows/:instanceId/workflow-resume")
  @ApiOperation({ summary: "Get Workflow Resume By Id" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.CURRENTSTEP.WORKFLOW_PAUSE,
    type: BaseResponse<status>,
  })
  async createWorkflowResume(
    @Body() dto: WorkflowResumeDto,
    @Param('instanceId') id: string,
    @Req() req: ExpressRequest,

  ): Promise<BaseResponse<status>> {
    const meta = extractMeta(req);
    const workflow = await this.statusService.workflowResume(id, dto, meta);


    return ResponseFactory.created(workflow, ResponseMessages.CURRENTSTEP.WORKFLOW_RESUME);
  }

    @Post("workflows/:instanceId/workflow-cancel")
  @ApiOperation({ summary: "Get Workflow Cancel By Id" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.CURRENTSTEP.WORKFLOW_CANCEL,
    type: BaseResponse<status>,
  })
  async createWorkflowCancel(
    @Body() dto: WorkflowCancel,
    @Param('instanceId') id: string,
    @Req() req: ExpressRequest,

  ): Promise<BaseResponse<status>> {
    const meta = extractMeta(req);
    const workflow = await this.statusService.workflowCancel(id, dto, meta);


    return ResponseFactory.created(workflow, ResponseMessages.CURRENTSTEP.WORKFLOW_CANCEL);
  }

  
    @Post("workflows/:instanceId/workflow-complete")
  @ApiOperation({ summary: "Get Workflow Complete By Id" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.CURRENTSTEP.WORKFLOW_COMPLETE,
    type: BaseResponse<status>,
  })
  async createWorkflowComplete(
    @Body() dto: WorkflowCompleteDto,
    @Param('instanceId') id: string,
    @Req() req: ExpressRequest,

  ): Promise<BaseResponse<status>> {
    const meta = extractMeta(req);
    const workflow = await this.statusService.workflowComplete(id, dto, meta);
  const parsedResponse = {
      ...workflow,
      workflowInput:
        typeof workflow.workflowInput === "string" ? JSON.parse(workflow.workflowInput) : workflow.workflowInput,
     
    };

    return ResponseFactory.created(parsedResponse, ResponseMessages.CURRENTSTEP.WORKFLOW_COMPLETE);
  }
}
