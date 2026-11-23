import {
  Controller,
  Post,
  Body,
  ValidationPipe,
  Get,
  Param,
  Query,
  UseInterceptors,
  UploadedFiles,
  Req,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { FileFieldsInterceptor } from "@nestjs/platform-express";
import { BaseResponse, ResponseFactory } from "@app/shared";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { extractMeta } from "@app/shared/utils/request-meta.util";
import { OrchestratorService } from "./workFlowOrchestrator.service";
import { CreateWorkflowDto, GetGhiDomainDto } from "./dto/Orchestrator.dto";
import { JwtTokenGuard } from "../../auth/guards/jwt-auth.guard";

@ApiTags("Orchestrator")
@ApiBearerAuth("access-token")
@UseGuards(JwtTokenGuard)
@Controller("orchestrator")
export class OrchestratorController {
  constructor(private readonly workFlowOrchestratorSvc: OrchestratorService) {}

  @Post("workflow")
  @ApiOperation({
    summary: "Execute workflow orchestration",
    description:
      "Creates and executes a workflow based on the workflow code. Can be customized per insurer and tracked by entity.",
  })
  @ApiResponse({
    status: 201,
    description: "Workflow execution initiated successfully",
    type: BaseResponse<any>,
  })
  @ApiResponse({
    status: 400,
    description: "Invalid request data",
  })
  @ApiResponse({
    status: 404,
    description: "Workflow definition not found",
  })
  @ApiConsumes("multipart/form-data", "application/json")
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: "file", maxCount: 1 },
      { name: "form97", maxCount: 1 },
      { name: "documents", maxCount: 10 },
      { name: "files", maxCount: 10 },
    ]),
  )
  async createWorkFlow(
    @Body(new ValidationPipe({ transform: true })) dto: CreateWorkflowDto,
    @UploadedFiles()
    files?: {
      file?: Express.Multer.File[];
      form97?: Express.Multer.File[];
      documents?: Express.Multer.File[];
      files?: Express.Multer.File[];
    },
    @Req() req?: any,
  ): Promise<BaseResponse<any>> {
    const meta = req ? extractMeta(req) : undefined;
    const incomingMeta = dto.metadata || dto.workFlowInPut?.metadata;
    const userId =
      (meta?.createdBy !== "system"
        ? meta?.createdBy
        : incomingMeta?.createdBy) || "system";
    const username =
      (meta?.username !== "system" ? meta?.username : incomingMeta?.username) ||
      userId;

    dto.metadata = {
      ...(incomingMeta || {}),
      ...(meta || {}),
      createdBy: userId,
      updatedBy: userId,
      username,
    };

    if (dto.workFlowInPut) {
      dto.workFlowInPut.metadata = dto.metadata;
    }

    if (files?.file?.[0] || files?.form97?.[0]) {
      if (!dto.workFlowInPut) {
        dto.workFlowInPut = {};
      }
      // Handle main file → fileBase64
      const mainFile = files?.file?.[0];
      if (mainFile) {
        dto.workFlowInPut.fileBase64 = mainFile.buffer.toString("base64");
        dto.workFlowInPut.fileName = dto.workFlowInPut.fileName || mainFile.originalname;
        dto.workFlowInPut.fileMimeType = mainFile.mimetype;
      }
      // Handle form97 file → form97 & form97Base64
      const form97File = files?.form97?.[0];
      if (form97File) {
        const form97Base64 = form97File.buffer.toString("base64");
        dto.workFlowInPut.form97 = form97Base64;
        dto.workFlowInPut.form97Base64 = form97Base64;
        dto.workFlowInPut.form97FileName = dto.workFlowInPut.form97FileName || form97File.originalname;
        dto.workFlowInPut.form97MimeType = form97File.mimetype;
      }
    }

    // Handle multiple binary documents → documents[*].fileContent (in-memory Base64 conversion)
    const uploadedDocs = files?.documents || files?.files || [];
    if (uploadedDocs.length > 0) {
      if (!dto.workFlowInPut) {
        dto.workFlowInPut = {};
      }
      if (!Array.isArray(dto.workFlowInPut.documents)) {
        dto.workFlowInPut.documents = [];
      }

      uploadedDocs.forEach((docFile, index) => {
        // Try matching by fileName first, otherwise match by array index
        let targetDoc = dto.workFlowInPut.documents.find(
          (d: any) =>
            d &&
            d.fileName &&
            d.fileName.toLowerCase() === docFile.originalname.toLowerCase(),
        );

        if (!targetDoc) {
          if (dto.workFlowInPut.documents[index]) {
            targetDoc = dto.workFlowInPut.documents[index];
          } else {
            targetDoc = {};
            dto.workFlowInPut.documents.push(targetDoc);
          }
        }

        targetDoc.fileContent = docFile.buffer.toString("base64");
        targetDoc.fileName = targetDoc.fileName || docFile.originalname;
        targetDoc.mimeType = targetDoc.mimeType || docFile.mimetype;
      });
    }
    if (dto.entityTypeId && !dto.entityId) {
      return ResponseFactory.validationError(
        [
          {
            code: "ENTITY_ID_REQUIRED",
            message: "entityId is required when entityType is provided",
          },
        ],
        "Invalid request data",
      );
    }

    const response =
      await this.workFlowOrchestratorSvc.createWorkFlowOrchestration(dto);
    // Changes made for Liberty: throw explicit error when orchestration returns no workflow object
    if (!response?.workflow) {
      const message =
        response?.error?.message ||
        response?.message ||
        "Workflow execution failed";
      throw ResponseFactory.internalError(message);
    }
    const workflow = response?.workflow;
    const parsedData =
      workflow?.outputData && typeof workflow.outputData === "string"
        ? JSON.parse(workflow.outputData)
        : workflow?.outputData;
    const finalOutput = {
      workflowInstanceId: workflow?.workflowInstanceId,
      entityId:
        workflow?.entityId ||
        dto.entityId ||
        (parsedData as any)?.entityId ||
        (parsedData as any)?.journeyId ||
        null,
      success: workflow?.success,
      outputData: parsedData,
    };

    return ResponseFactory.created(
      finalOutput,
      ResponseMessages.WORKFLOWORCHESTRATOR.CREATESUCCESS,
    );
  }

  /**
   * Get workflow completion status (for polling)
   */
  @Get("workflows/:id/completion")
  @ApiOperation({
    summary: "Get workflow completion status",
    description:
      "Poll for workflow execution status including progress, timing, and step details. Use this endpoint to track async workflow execution.",
  })
  @ApiParam({
    name: "id",
    description: "Workflow instance ID",
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: "Workflow completion status retrieved successfully",
    schema: {
      example: {
        success: true,
        data: {
          workflowInstanceId: "wf-123-456",
          status: "running",
          isComplete: false,
          progress: {
            total: 10,
            completed: 7,
            failed: 0,
            pending: 2,
            running: 1,
            percentage: 70,
          },
          timing: {
            startedAt: "2024-02-15T10:00:00Z",
            completedAt: null,
            duration: 45000,
            estimatedCompletion: "2024-02-15T10:02:30Z",
          },
          steps: [
            {
              stepCode: "VALIDATE_CUSTOMER",
              stepName: "Validate Customer",
              stepOrder: 1,
              stepStatus: "completed",
              startedAt: "2024-02-15T10:00:00Z",
              completedAt: "2024-02-15T10:00:05Z",
              duration: 5000,
              hasError: false,
              errorMessage: null,
            },
          ],
          nextAction: {
            type: "poll",
            message: "3 step(s) still processing - continue polling",
            pollAfterMs: 2000,
          },
        },
        message: "Workflow status retrieved",
      },
    },
  })
  async getWorkflowCompletion(
    @Param("id") workflowInstanceId: string,
  ): Promise<BaseResponse<any>> {
    const response =
      await this.workFlowOrchestratorSvc.getWorkflowCompletion(
        workflowInstanceId,
      );

    return ResponseFactory.success(
      response,
      "Workflow completion status retrieved",
    );
  }

  @Get("workflows/:id/summary")
  @ApiOperation({
    summary: "Get workflow summary",
    description:
      "Get a quick summary of workflow execution status without detailed step information.",
  })
  @ApiParam({
    name: "id",
    description: "Workflow instance ID",
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: "Workflow summary retrieved successfully",
  })
  async getWorkflowSummary(
    @Param("id") workflowInstanceId: string,
  ): Promise<BaseResponse<any>> {
    try {
      const response =
        await this.workFlowOrchestratorSvc.getWorkflowCompletion(
          workflowInstanceId,
        );

      return ResponseFactory.success(
        response,
        "Workflow completion status retrieved",
      );
    } catch (error) {
      if (error.message?.includes("not found")) {
        return ResponseFactory.notFound(
          `Workflow not found: ${workflowInstanceId}`,
        );
      }

      return ResponseFactory.internalError(
        `Failed to retrieve workflow status: ${error.message}`,
      );
    }
  }

  /**
   * Check if workflow is complete
   */
  @Get("workflows/:id/is-complete")
  @ApiOperation({
    summary: "Check if workflow is complete",
    description:
      "Quick endpoint to check if a workflow has finished executing.",
  })
  @ApiParam({
    name: "id",
    description: "Workflow instance ID",
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: "Workflow completion check performed",
  })
  async isWorkflowComplete(
    @Param("id") workflowInstanceId: string,
  ): Promise<BaseResponse<any>> {
    const response =
      await this.workFlowOrchestratorSvc.isWorkflowComplete(workflowInstanceId);

    return ResponseFactory.success(
      response,
      "Workflow completion status checked",
    );
  }

  @Post("ghi/domain")
  @ApiOperation({
    summary: "Get GHI Domain master data details",
    description:
      "Retrieves domain master data from GHI using hybrid encryption",
  })
  @ApiResponse({
    status: 200,
    description: "Domain details retrieved successfully",
  })
  async getGhiDomain(
    @Body(new ValidationPipe({ transform: true })) dto: GetGhiDomainDto,
  ): Promise<BaseResponse<any>> {
    const response = await this.workFlowOrchestratorSvc.getGhiDomain(dto);

    if (!response.success) {
      return ResponseFactory.badRequest(
        response.message || "Failed to retrieve GHI Domain details",
      );
    }

    return ResponseFactory.success(
      response.data,
      response.message || "GHI Domain details retrieved",
    );
  }

  @Get("journey-history")
  @ApiOperation({
    summary: "List journey workflows grouped by entityId and userId",
    description:
      "Returns workflows and execution steps grouped by journey entityId and userId",
  })
  async listJourneyWorkflows(
    @Query() query: any,
    @Req() req?: any,
  ): Promise<BaseResponse<any>> {
    const meta = req ? extractMeta(req) : undefined;
    const result = await this.workFlowOrchestratorSvc.listJourneyWorkflows({
      ...query,
      meta,
    });
    return ResponseFactory.success(
      result,
      "Journey history fetched successfully",
    );
  }
}
