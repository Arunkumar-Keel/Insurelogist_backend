import { Controller, Get, Param, Req } from '@nestjs/common';
import { StatusService } from './status.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';

@Controller('orchestration')
export class StatusController {
  constructor(private readonly statusService: StatusService) {}


   @Get("workflows/:instanceId/status")
    @ApiOperation({ summary: "Get a  Key Value Category by ID" })
    @ApiResponse({
      status: 200,
      description: ResponseMessages.CATEGORY.CREATE_SUCCESS,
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
  
}
