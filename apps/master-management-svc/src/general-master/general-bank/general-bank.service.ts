import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from './dto/general-bank.dto';
import { GeneralBank } from './interface/general-bank.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
import { ResponseFactory } from '@app/shared';

@Injectable()
export class GeneralBankService {

  constructor(
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,
    @Inject('LOGGER') private readonly logger: Logger,
  ) { }

  private mapBank(item: any) {
    return {
      id: item?.id,
      name: item?.name,
      logo: item?.logo,
      isActive: item?.isActive,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      createdBy: item?.createdBy,
      updatedBy: item?.updatedBy
    };
  }

  async createGeneralBank(payload: { meta?: any } & CreateGeneralBankDto) {
    const { meta, ...dto } = payload;

    try {
      const existingBank = await this.repo.findFirst<GeneralBank>(
        'generalBank',
        { name: dto.name, isDeleted: false }
      );

      if (existingBank) {
        this.logger.warn(
          { action: 'CREATE_BANK_DUPLICATE', bankName: dto.name, existingId: existingBank.id },
          `Bank with name '${dto.name}' already exists`
        );


        return ResponseFactory.conflict(ResponseMessages.GENERALBANK.ALREADY_EXISTS);
      }

      const newBank = await this.repo.create<GeneralBank, Partial<GeneralBank>>(
        'generalBank',
        {
          name: dto.name,
          logo: dto.logo,
          isActive: dto.isActive ?? true,
          isDeleted: false,
          createdAt: new Date(),
          createdBy: meta?.createdBy,
        }
      );
      this.logger.info(
        { action: 'CREATE_BANK_SUCCESS', bankId: newBank.id },
        `Bank '${dto.name}' created successfully`
      );

      await this.auditHelper.log({
        entityTypeId: 'generalBank',
        entityId: newBank.id,
        actionDesc: 'CREATE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        deltaData: newBank,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      return this.mapBank(newBank);
    } catch (error) {
      this.logger.error(
        { action: 'CREATE_BANK_ERROR', bankName: dto.name, error: error.message, stack: error.stack },
        'Error occurred while creating bank'
      );

      await this.auditHelper.log({
        entityTypeId: 'generalBank',
        actionDesc: 'CREATE',
        sourceService: 'master-management-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      throw error;
    }

  }

  async getGeneralBank(id: string, meta?: any) {
    try {
      const generalBank = await this.repo.findActiveById<GeneralBank>(
        'generalBank',
        id
      );

      if (!generalBank) {
        this.logger.warn(
          { action: 'GET_BANK_NOT_FOUND', bankId: id },
          `Bank with ID ${id} not found`
        );
      }
      this.logger.info(
        { action: 'GET_BANK_SUCCESS', bankId: id },
        'Bank retrieved successfully'
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'generalBank',
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'master-management-svc',
          severity: 'INFO',
          deltaData: generalBank,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      }
      return this.mapBank(generalBank);
    } catch (error) {
      this.logger.error(
        { action: 'GET_BANK_ERROR', bankId: id, error: error.message, stack: error.stack },
        'Error occurred while fetching bank'
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'generalBank',
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'master-management-svc',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      }
      throw error;

    }
  }

  async updateBank(id: string, dto: UpdateGeneralBankDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<GeneralBank>(
        'generalBank',
        { id, isDeleted: false }
      );

      if (!existing) {
        this.logger.warn(
          { action: 'UPDATE_BANK_NOT_FOUND', bankId: id },
          `Bank with ID ${id} not found`
        );


        return ResponseFactory.notFound(ResponseMessages.GENERALBANK.NOT_FOUND);
      }

      const updatedBank = await this.repo.update<GeneralBank, Partial<GeneralBank>>(
        'generalBank',
        { id },
        {
          ...dto,
          updatedAt: new Date(),
        }
      );

      this.logger.info(
        { action: 'UPDATE_BANK_SUCCESS', bankId: id },
        'Bank updated successfully'
      );

      await this.auditHelper.log({
        entityTypeId: 'generalBank',
        entityId: id,
        actionDesc: 'UPDATE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        fullBeforeData: existing,
        fullAfterData: updatedBank,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      return this.mapBank(updatedBank);
    } catch (error) {
      this.logger.error(
        { action: 'UPDATE_BANK_ERROR', bankId: id, error: error.message, stack: error.stack },
        'Error occurred while updating bank'
      );

      await this.auditHelper.log({
        entityTypeId: 'generalBank',
        entityId: id,
        actionDesc: 'UPDATE_ERROR',
        sourceService: 'master-management-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      throw error;
    }
  }

  async listGeneralBank(payload: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    isActive?: boolean;
    dropdown?: boolean;
    createdBy?: string;
    updatedBy?: string
  }) {
    try {
      const { where, orderBy, take, skip, select } = buildQueryOptions({
        entityName: 'generalBank',
        filters: { isActive: payload.isActive },
        searchTerm: payload.searchTerm,
        sortBy: payload.sortBy,
        sortOrder: payload.sortOrder,
        page: payload.page,
        limit: payload.limit,
        dropdown: payload.dropdown,
        deletedField: 'isDeleted',
      });

      const items = await this.repo.findAll<GeneralBank>('generalBank', { where, orderBy, take, skip, select });
      const totalItems = await this.repo.count<GeneralBank>('generalBank', where);
      const limit = payload.limit || totalItems || 0;
      return {
        items: items.map(i => this.mapBank(i)),
        totalItems,
        currentPage: payload.page ,
        totalPages: Math.ceil(totalItems / limit),
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_GENERAL_BANK_ERROR",
          error: error.message,
          stack: error.stack,

        },
        "Error occurred while listing general bank"
      );

      throw error;
    }
  }

  async deleteGeneralBank(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids) ? ids.filter(Boolean) : [ids].filter(Boolean);

      const existingBanks = await this.repo.findAll<GeneralBank>('generalBank', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      if (!existingBanks.length) {
        this.logger.warn(
          { action: 'DELETE_BANK_NOT_FOUND', bankIds: idArray },
          'No active banks found for the given IDs'
        );

        return ResponseFactory.notFound(
          `Banks with IDs ${idArray.join(', ')} not found or already deleted`,
        );
      }

      const foundIds = existingBanks.map(bank => bank.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: 'DELETE_BANK_PARTIAL_NOT_FOUND', notFoundIds },
          'Some banks were not found'
        );

        return ResponseFactory.notFound(
          `Banks with IDs ${notFoundIds.join(', ')} not found or already deleted`,
        );
      }

      await this.repo.updateMany(
        'generalBank',
        { id: { in: foundIds } },
        { isDeleted: true, deletedAt: new Date(), deletedBy: meta?.createdBy, },
      );

      this.logger.info(
        { action: 'DELETE_BANK_SUCCESS', deletedIds: foundIds },
        'Banks deleted successfully'
      );

      await this.auditHelper.log({
        entityTypeId: 'generalBank',
        entityId: foundIds.join(','),
        actionDesc: 'DELETE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        metadata: { deletedIds: foundIds },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
    }
    catch (error) {
      this.logger.error(
        { action: 'DELETE_GENERAL_BANK_ERROR', ids, error: error.message, stack: error.stack },
        'Error occurred while deleting addons'
      );

      await this.auditHelper.log({
        entityTypeId: 'generalBank',
        entityId: Array.isArray(ids) ? ids.join(',') : ids,
        actionDesc: 'DELETE',
        sourceService: 'master-management-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      throw error;
    }
  }


}