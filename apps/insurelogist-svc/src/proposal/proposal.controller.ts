import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { ProposalService } from './proposal.service';
import { CreateProposalTransactionDto, UpdateProposalTransactionStatusDto } from './dto/proposal.dto';

@Controller()
export class ProposalController {
  constructor(private readonly proposalService: ProposalService) { }

  @GrpcMethod('InsurelogistService', 'CreateProposalTransaction')
  async createProposalTransaction(data: any) {
    const { meta, ...dto } = data;
    const resolvedProposalNumber =
      data.proposalNumber ||
      data.proposalNo ||
      data.proposalId ||
      data.proposal_id ||
      data.proposal_no ||
      data.proposal_number ||
      undefined;

    const createDto: CreateProposalTransactionDto = {
      ...dto,
      proposalNumber: resolvedProposalNumber,
      gProductId: data.gProductId || data.g_product_id,
      gSubProductId: data.gSubProductId || data.g_sub_product,
      insurerCode: data.insurerCode,
      premiumAmount: data.premiumAmount ? Number(data.premiumAmount) : undefined,
      loadingAmount: data.loadingAmount ? Number(data.loadingAmount) : undefined,
      metadata: data.metadata ? (typeof data.metadata === 'string' ? JSON.parse(data.metadata) : data.metadata) : undefined,
    };
    return this.proposalService.createTransaction({
      ...createDto,
      ...(data.insurerId || data.gInsurerId ? { insurerId: data.insurerId || data.gInsurerId } : {}),
      meta,
    });
  }

  @GrpcMethod('InsurelogistService', 'GetProposalTransaction')
  async getProposalTransaction(data: any) {
    return this.proposalService.getTransaction(data.id, data.transactionId, data.meta);
  }

  @GrpcMethod('InsurelogistService', 'UpdateProposalTransactionStatus')
  async updateProposalTransactionStatus(data: any) {
    const { meta, ...dto } = data;
    const resolvedProposalNumber =
      data.proposalNumber ||
      data.proposalNo ||
      data.proposalId ||
      data.proposal_id ||
      data.proposal_no ||
      data.proposal_number ||
      undefined;

    const updateDto: UpdateProposalTransactionStatusDto = {
      entityId: data.entityId || data.entity_id,
      proposalStatus: data.proposalStatus,
      policyNumber: data.policyNumber || data.policyNo || data.policy_number,
      proposalNumber: resolvedProposalNumber,
      transactionId: data.transactionId,
      orderId: data.orderId,
      policyDocumentUrl: data.policyDocumentUrl,
      policyUploadStatus: data.policyUploadStatus,
      policyUploadResponse: data.policyUploadResponse ? (typeof data.policyUploadResponse === 'string' ? JSON.parse(data.policyUploadResponse) : data.policyUploadResponse) : undefined,
      policyUploadError: data.policyUploadError,
      policyUploadRetryCount: data.policyUploadRetryCount !== undefined ? Number(data.policyUploadRetryCount) : undefined,
      policyUploadAttemptedAt: data.policyUploadAttemptedAt ? new Date(data.policyUploadAttemptedAt) : undefined,
      uwDecision: data.uwDecision,
      uwRemarks: data.uwRemarks,
      premiumAmount: data.premiumAmount !== undefined && data.premiumAmount !== null ? Number(data.premiumAmount) : undefined,
      loadingAmount: data.loadingAmount !== undefined && data.loadingAmount !== null ? Number(data.loadingAmount) : undefined,
      metadata: data.metadata ? (typeof data.metadata === 'string' ? JSON.parse(data.metadata) : data.metadata) : undefined,
      gProductId: data.gProductId || data.g_product_id,
      gSubProductId: data.gSubProductId || data.g_sub_product,
      insurerCode: data.insurerCode,
    };
    const lookupId = data.id || data.entityId || data.entity_id;
    return this.proposalService.updateStatus(
      lookupId,
      {
        ...updateDto,
        ...(data.insurerId || data.gInsurerId ? { insurerId: data.insurerId || data.gInsurerId } : {}),
      } as any,
      meta,
    );
  }

  @GrpcMethod('InsurelogistService', 'GetJourneyDomainDetails')
  async getJourneyDomainDetails(data: any) {
    const entityIds: string[] = Array.isArray(data.entityIds) ? data.entityIds : [];
    return this.proposalService.getJourneyDomainDetails(entityIds, data.meta);
  }

  @GrpcMethod('InsurelogistService', 'GetProposalDashboardStats')
  async getProposalDashboardStats(data: any) {
    return this.proposalService.getProposalDashboardStats({
      userId: data.userId,
      gProductId: data.gProductId,
    });
  }

  @GrpcMethod('InsurelogistService', 'GetAllPolicies')
  async getAllPolicies(data: any) {
    return this.proposalService.getAllPolicies({
      page: data.page,
      limit: data.limit,
      gProductId: data.gProductId,
      gSubProductId: data.gSubProductId,
      userId: data.userId,
      search: data.search,
      status: data.status,
      startDate: data.startDate,
      endDate: data.endDate,
      isDownloaded: data.isDownloaded,
      meta: data.meta,
    });
  }
}
