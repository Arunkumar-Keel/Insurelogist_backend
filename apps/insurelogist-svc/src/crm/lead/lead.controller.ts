import { Controller } from '@nestjs/common';
import { LeadService } from './lead.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateLeadRequestDto, UpdateLeadRequestDto } from './dto/lead.dto';

@Controller('lead')
export class LeadController {
  constructor(private readonly leadService: LeadService) { }


  @GrpcMethod('InsurelogistService', 'CreateLead')
  async createLead(dto: CreateLeadRequestDto) {
    const { lead, addresses, contacts } = dto;
    const meta = lead?.meta;
    const result = await this.leadService.createLead({
      ...lead,
      addresses,
      contacts,
    }, meta);

    return result;
  }

 @GrpcMethod('InsurelogistService', 'CreateLeadNew')
  async createLeadNew(dto: CreateLeadRequestDto) {
    const { lead, addresses, contacts } = dto;
    const meta = lead?.meta;
    const result = await this.leadService.createLead({
      ...lead,
      addresses,
      contacts,
    }, meta);

    return result;
  }


  @GrpcMethod('InsurelogistService', 'updateLead')
  async updateLead(dto: UpdateLeadRequestDto) {
    const { lead, addresses, contacts } = dto;
    const meta = lead?.meta;

  return await this.leadService.updateLead(
      lead.id,
      {
        ...lead,
        addresses,
        contacts,
      },meta
    );
    ;
  }

  @GrpcMethod('InsurelogistService', 'GetLead')
  async getLead(payload: { id: string;meta?:any }) {
    const { id,meta } = payload;
    return await this.leadService.getLead(id,meta);

  }

  @GrpcMethod('InsurelogistService', 'ListLead')
  async listLead(payload: any): Promise<{
    items: any[];
    total: number;
    page: number;
    limit: number;
    totalPages?: number;
  }> {
    const {
      page = 1,
      limit = 10,
      isActive,
      sourceTypeId,
      createdBy,
      updatedBy,
      pospId,
      pospCode,
      statusId,
      gProductId,
      gSubProductId,
      dispositionId,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
      assignedToOpsId,
      clusterLeadId,
      deleted
    } = payload;
    const filters: Record<string, any> = {};
    if (isActive !== undefined) filters.isActive = isActive;
    if (sourceTypeId) filters.sourceTypeId = sourceTypeId;
    if (createdBy) filters.createdBy = createdBy;
    if (updatedBy) filters.updatedBy = updatedBy;
    if (pospId !== undefined) filters.pospId = pospId;
    if (pospCode !== undefined) filters.pospCode = pospCode;
    if (statusId !== undefined) filters.statusId = statusId;
    if (gProductId !== undefined) filters.gProductId = gProductId;
    if (gSubProductId !== undefined) filters.gSubProductId = gSubProductId;
    if (dispositionId !== undefined) filters.dispositionId = dispositionId;
    if (assignedToOpsId !== undefined) filters.assignedToOpsId = assignedToOpsId;
    if (clusterLeadId !== undefined) filters.clusterLeadId = clusterLeadId;
    if (deleted !== undefined) filters.isDeleted = deleted;

    const result = await this.leadService.listLead({
      page,
      limit,
      searchTerm,
      sortBy,
      sortOrder,
      dropdown,
      filters,
    },payload.meta);
    return {
      items: result.items,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.total,
    };
  }
  @GrpcMethod('InsurelogistService', 'DeleteLead')
  async DeleteLead(data: { ids: string[] }) {
    await this.leadService.deleteLead(data.ids); return {};
  }

  @GrpcMethod('InsurelogistService', 'ReassignLead')
  async reassignLead(payload: { leadId: string; newAssigneeId: string; meta?: any }) {
    return await this.leadService.reassignLead(payload.leadId, payload.newAssigneeId, payload.meta);
  }

  @GrpcMethod('InsurelogistService', 'GetLeadHistory')
  async getLeadHistory(payload: { id: string; meta?: any }) {
    return await this.leadService.getLeadHistory(payload.id, payload.meta);
  }

  @GrpcMethod('InsurelogistService', 'ListLeadHistory')
  async listLeadHistory(payload: any) {
    return await this.leadService.listLeadHistory(payload, payload.meta);
  }

  @GrpcMethod('InsurelogistService', 'GetTelecallersDropdown')
  async getTelecallersDropdown(payload: { clusterLeadId: string; tenantId?: string; meta?: any }) {
    const token = payload.meta?.authorization;
    return await this.leadService.getTelecallersDropdown(payload.clusterLeadId, token, payload.tenantId);
  }
}
