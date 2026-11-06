import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request as ExpressRequest } from 'express';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { ProposalService } from './proposal.service';
import { CreateProposalTransactionDto } from './dto/create-proposal-transaction.dto';
import { UpdateProposalTransactionDto } from './dto/update-proposal-transaction.dto';

@ApiTags('Insurelogist - Proposal')
@ApiBearerAuth('access-token')
@Controller(['proposal', 'insurelogist/proposal'])
export class ProposalController {
  constructor(private readonly proposalService: ProposalService) {}

  @Post('transaction')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create proposal transaction',
    description: 'Creates a proposal transaction record via insurelogist-svc gRPC microservice.',
  })
  @ApiResponse({
    status: 201,
    description: 'Proposal transaction created successfully',
    type: BaseResponse,
  })
  async createTransaction(
    @Body() dto: CreateProposalTransactionDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const result = await this.proposalService.createProposalTransaction(dto, meta);
    return ResponseFactory.created(result, 'Proposal transaction created successfully');
  }

  @Get('transaction/:id')
  @ApiOperation({
    summary: 'Get proposal transaction',
    description: 'Retrieves a proposal transaction by ID or transaction ID.',
  })
  @ApiParam({ name: 'id', description: 'Proposal transaction UUID' })
  @ApiQuery({ name: 'transactionId', required: false, description: 'Optional transaction ID filter' })
  @ApiResponse({
    status: 200,
    description: 'Proposal transaction retrieved successfully',
    type: BaseResponse,
  })
  async getTransaction(
    @Param('id') id: string,
    @Query('transactionId') transactionId: string,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const result = await this.proposalService.getProposalTransaction(id, transactionId, meta);
    return ResponseFactory.success(result, 'Proposal transaction retrieved successfully');
  }

  @Put('transaction/:id')
  @ApiOperation({
    summary: 'Update proposal transaction status',
    description: 'Updates a proposal transaction status and associated details.',
  })
  @ApiParam({ name: 'id', description: 'Proposal transaction UUID' })
  @ApiResponse({
    status: 200,
    description: 'Proposal transaction updated successfully',
    type: BaseResponse,
  })
  async updateTransaction(
    @Param('id') id: string,
    @Body() dto: UpdateProposalTransactionDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const result = await this.proposalService.updateProposalTransaction(id, dto, meta);
    return ResponseFactory.success(result, 'Proposal transaction updated successfully');
  }
}

