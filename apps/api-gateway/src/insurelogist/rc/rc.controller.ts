import { Body, Controller, Post, Req } from '@nestjs/common';
import { RcService } from './rc.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import type { Request as ExpressRequest } from 'express';
import { RawRcDto } from './dto/rc.dto';
import { ResponseMessages } from '@app/shared/utils/response-messages';

@Controller()
export class RcController {
  constructor(private readonly rcService: RcService) {}

  @Post('rc')
      @ApiOperation({ summary: "Create a new  Key Value Category" })
      @ApiResponse({
        status: 201,
        description: "RTO created successfully",
        type: BaseResponse<RawRcDto>,
      })
      async createRto(
        @Body() dto: RawRcDto,
        @Req() req: ExpressRequest,
        
      ): Promise<BaseResponse<RawRcDto>> {
        const meta = extractMeta(req);
        const rc = await this.rcService.createRto(dto,meta);
        const parsedResponse = {
      ...rc,
      raw: typeof rc.raw === 'string'
        ? JSON.parse(rc.raw)
        : rc.raw,
    
    };
        return ResponseFactory.created(parsedResponse, ResponseMessages.RTO.CREATESUCCESS);
      }
    

  
}
