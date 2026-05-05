import {
  Controller,
  Post,
  Body,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Request as ExpressRequest } from 'express';
import { LeadService } from './lead.service';
import { CreateLeadDto } from './dto/lead.dto';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { extractMeta } from '@app/shared/utils/request-meta.util';

@ApiTags('CRM – Leads')
@Controller('insurelogist/crm/lead-new')
export class LeadNewController {
  constructor(private readonly leadService: LeadService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new lead (Public)',
    description: 'Creates a lead without authorization.',
  })
  @ApiResponse({ status: 201, description: ResponseMessages.LEAD.CREATE_SUCCESS, type: BaseResponse })
  @ApiResponse({ status: 400, description: 'Validation error' })
  async createLead(
    @Body() dto: CreateLeadDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const lead = await this.leadService.CreateLead({ ...dto, meta });
    return ResponseFactory.created(lead, ResponseMessages.LEAD.CREATE_SUCCESS);
  }
}
