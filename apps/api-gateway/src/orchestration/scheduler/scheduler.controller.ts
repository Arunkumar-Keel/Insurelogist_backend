import { Controller, Post, Param, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiResponse } from "@nestjs/swagger/dist";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { BaseResponse, ResponseFactory } from "@app/shared";
import { extractMeta } from "@app/shared/utils/request-meta.util";
import { JwtTokenGuard } from "../../auth/guards/jwt-auth.guard";
import { SchedulerService } from "./scheduler.service";
import type { Request as ExpressRequest } from "express";

@Controller("orchestration")
@ApiBearerAuth("access-token")
@UseGuards(JwtTokenGuard)
export class SchedulerController {
  constructor(private readonly schedulerService: SchedulerService) {}

  @Post("scheduler/key-rotation/:authConfigId")
  @ApiOperation({ summary: "Trigger key rotation for an insurer" })
  @ApiResponse({
    status: 200,
    description: "Key rotation triggered successfully",
    type: BaseResponse<any>,
  })
  async triggerKeyRotation(
    @Param("authConfigId") authConfigId: string,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const result = await this.schedulerService.triggerKeyRotation(
      authConfigId,
      meta,
    );
    return ResponseFactory.success(
      result,
      "Key rotation triggered successfully",
    );
  }
}
