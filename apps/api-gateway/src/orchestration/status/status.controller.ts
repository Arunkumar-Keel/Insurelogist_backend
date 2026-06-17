import { Body, Controller, Get, Param, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { StatusService } from './status.service';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { WorkflowCancel, WorkflowCompleteDto, WorkflowPauseDto, WorkflowResumeDto } from './dto/workflow-pause.dto';
import { status } from '@grpc/grpc-js/build/src';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';
import { ParsedWorkflowStepResult } from './interface/status.interface';
import type { Response as ExpressResponse } from 'express';


@Controller('orchestration')
export class StatusController {
  constructor(private readonly statusService: StatusService) { }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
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

    const parseJSON = (data: any) => {
      if (typeof data !== "string") return data;
      try {
        return JSON.parse(data);
      } catch {
        return data;
      }
    };

    return ResponseFactory.success(
      {
        ...category,

        steps: category.steps?.map((step) => ({
          ...step,
          outputData: parseJSON(step.outputData),
        })),

        currentStep: category.currentStep
          ? {
            ...category.currentStep,
            outputData: parseJSON(category.currentStep.outputData),
          }
          : null,
      },
      ResponseMessages.STATUS.FETCH_SUCCESS
    );
  }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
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

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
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

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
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

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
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

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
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


  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Get('workflows/:instanceId/result')
  @ApiOperation({ summary: 'Get workflow result by instance ID' })
  @ApiQuery({ name: 'includeStepDetails', required: false, type: Boolean })
  @ApiQuery({ name: 'includeContextData', required: false, type: Boolean })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.WORKFLOW_RESULT.FETCH_SUCCESS,
    type: BaseResponse<any>,
  })
  async getWorkflowResult(
    @Param('instanceId') instanceId: string,
    @Query('includeStepDetails') includeStepDetails?: string,
    @Query('includeContextData') includeContextData?: string,
    @Req() req?: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    // const meta = extractMeta(req);

    const result = await this.statusService.getWorkflowResult(
      instanceId,
      includeStepDetails === 'true',
      includeContextData === 'true',
    );

    return ResponseFactory.success(
      result,
      ResponseMessages.WORKFLOW_RESULT.FETCH_SUCCESS,
    );
  }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Get(':instanceId/steps/:stepCode/result')
  @ApiOperation({ summary: 'Get detailed result for a specific workflow step' })
  @ApiParam({
    name: 'instanceId',
    description: 'Workflow instance ID',
    example: '0105d273-a17c-46d7-aba3-e74013479c93',
  })
  @ApiParam({
    name: 'stepCode',
    description: 'Step code to get result for',
    example: 'SBI_QUOTE_API_CALL',
  })
  @ApiResponse({
    status: 200,
    description: 'Step result retrieved successfully',
    schema: {
      example: {
        success: true,
        message: 'Step result retrieved successfully',
        data: {
          workflowInstanceId: '0105d273-a17c-46d7-aba3-e74013479c93',
          workflowStatus: 'completed',
          step: {
            workflowStepId: 'step-uuid-456',
            stepCode: 'SBI_QUOTE_API_CALL',
            stepName: 'SBI Quote API Call',
            stepOrder: 2,
            stepType: 'service-task',
            stepTypeCode: 'SERVICE_TASK',
            config: {
              serviceUrl: 'https://api.example.com/validate',
              timeout: 30000,
            },
          },
          execution: {
            status: 'COMPLETED',
            statusName: 'Completed',
            startedAt: '2026-01-08T10:00:00.000Z',
            completedAt: '2026-01-08T10:00:05.000Z',
            executionDuration: '5.00 seconds',
            retryCount: 0,
          },
          data: {
            inputData: {
              customerId: '12345',
              documentType: 'passport',
            },
            outputData: {
              isValid: true,
              validationScore: 95,
            },
          },
          error: null,
          metadata: {
            createdAt: '2026-01-08T09:59:58.000Z',
            updatedAt: '2026-01-08T10:00:05.000Z',
          },
        },
        timestamp: '2026-01-30T08:55:28.123Z',
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Workflow instance or step not found',
    schema: {
      example: {
        success: false,
        message: "Step 'SBI_QUOTE_API_CALL' has not been executed yet",
        data: null,
        error: {
          statusCode: 404,
          message: "Step 'SBI_QUOTE_API_CALL' has not been executed yet",
        },
        timestamp: '2026-01-30T08:55:28.123Z',
      },
    },
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
    schema: {
      example: {
        success: false,
        message: 'Failed to retrieve workflow step result',
        data: null,
        error: {
          statusCode: 500,
          message: 'Failed to retrieve workflow step result',
        },
        timestamp: '2026-01-30T08:55:28.123Z',
      },
    },
  })

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  async getWorkflowStepResult(
    @Param('instanceId') instanceId: string,
    @Param('stepCode') stepCode: string,
    @Req() req: ExpressRequest, // remove the ?
  ): Promise<BaseResponse<ParsedWorkflowStepResult>> {
    try {
      const meta = extractMeta(req);

      const result = await this.statusService.getWorkflowStepResult(
        instanceId,
        stepCode,
        meta,
      );

      return ResponseFactory.success(
        result,
        'Step result retrieved successfully',
      );
    } catch (error) {
      if (error.code === 5) {
        return ResponseFactory.notFound(error.message || error.details);
      } else if (error.code === 13) {
        return ResponseFactory.internalError(error.message || error.details);
      }
      throw error;
    }
  }
  @Get('workflows/:insuranceId/redirect')
  @ApiOperation({ summary: 'Redirect to workflow status' })
  redirectToWorkflow(
    @Param('insuranceId') insuranceId: string,
    @Res() res: ExpressResponse,
  ) {
    const url = `http://localhost:3001/api/v1/reference/general/country`;
    return res.redirect(302, url);
  }

}
