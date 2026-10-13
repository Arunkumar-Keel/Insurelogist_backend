import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { ProposalService } from './proposal.service';
import { CreateProposalTransactionDto, UpdateProposalTransactionStatusDto } from './dto/proposal.dto';

@Controller()
export class ProposalController {
  constructor(private readonly proposalService: ProposalService) {}

  @GrpcMethod('InsurelogistService', 'CreateProposalTransaction')
  async createProposalTransaction(data: any) {
    const { meta, ...dto } = data;
    const createDto: CreateProposalTransactionDto = {
      ...dto,
      gProductId: data.gProductId || data.g_product_id,
      gSubProductId: data.gSubProductId || data.g_sub_product,
      premiumAmount: data.premiumAmount ? Number(data.premiumAmount) : undefined,
      loadingAmount: data.loadingAmount ? Number(data.loadingAmount) : undefined,
      metadata: data.metadata ? (typeof data.metadata === 'string' ? JSON.parse(data.metadata) : data.metadata) : undefined,
    };
    return this.proposalService.createTransaction({ ...createDto, meta });
  }

  @GrpcMethod('InsurelogistService', 'GetProposalTransaction')
  async getProposalTransaction(data: any) {
    return this.proposalService.getTransaction(data.id, data.transactionId, data.meta);
  }

  @GrpcMethod('InsurelogistService', 'UpdateProposalTransactionStatus')
  async updateProposalTransactionStatus(data: any) {
    const { meta, ...dto } = data;
    const updateDto: UpdateProposalTransactionStatusDto = {
      proposalStatus: data.proposalStatus,
      policyNumber: data.policyNumber,
      proposalNumber: data.proposalNumber,
      transactionId: data.transactionId,
      orderId: data.orderId,
      policyDocumentUrl: data.policyDocumentUrl,
      uwDecision: data.uwDecision,
      uwRemarks: data.uwRemarks,
      premiumAmount: data.premiumAmount !== undefined && data.premiumAmount !== null ? Number(data.premiumAmount) : undefined,
      loadingAmount: data.loadingAmount !== undefined && data.loadingAmount !== null ? Number(data.loadingAmount) : undefined,
      metadata: data.metadata ? (typeof data.metadata === 'string' ? JSON.parse(data.metadata) : data.metadata) : undefined,
      gProductId: data.gProductId || data.g_product_id,
      gSubProductId: data.gSubProductId || data.g_sub_product,
    };
    return this.proposalService.updateStatus(data.id, updateDto, meta);
  }

  @GrpcMethod('InsurelogistService', 'GetJourneyDomainDetails')
  async getJourneyDomainDetails(data: any) {
    const entityIds: string[] = Array.isArray(data.entityIds) ? data.entityIds : [];
    return this.proposalService.getJourneyDomainDetails(entityIds, data.meta);
  }
}
