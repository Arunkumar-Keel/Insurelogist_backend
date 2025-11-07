import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from './dto/general-bank.dto';
import { GeneralBank } from './interface/general-bank.interface';
import { ResponseFactory } from '@app/shared';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';

@Injectable()
export class GeneralBankService {
  private readonly repo: RepositoryService;

  constructor(private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {
    this.repo = new RepositoryService(prisma);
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

        await this.auditHelper.log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalBank'),
          entityId: existingBank.id,
          actionDesc: 'CREATE',
          sourceService: 'master-service',
          severity: 'WARN',
          metadata: { attemptedName: dto.name },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        });

        return ResponseFactory.conflict(ResponseMessages.GENERALBANK.ALREADY_EXISTS);
      }

      const newBank = await this.repo.create<GeneralBank, Partial<GeneralBank>>(
        'generalBank',
        {
          name: dto.name,
          isActive: dto.isActive ?? true,
          isDeleted: false,
          createdAt: new Date(),
        }
      );
      this.logger.info(
        { action: 'CREATE_BANK_SUCCESS', bankId: newBank.id },
        `Bank '${dto.name}' created successfully`
      );

      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalBank'),
        entityId: newBank.id,
        actionDesc: 'CREATE',
        sourceService: 'master-service',
        severity: 'INFO',
        fullAfterData: newBank,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      return newBank;
    } catch (error) {
      this.logger.error(
        { action: 'CREATE_BANK_ERROR', bankName: dto.name, error: error.message, stack: error.stack },
        'Error occurred while creating bank'
      );

      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalBank'),
        actionDesc: 'CREATE',
        sourceService: 'master-service',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      throw error;
    }

  }
  async getGeneralBank(id: string, meta?: any) {
    try {
      const generalBank = await this.repo.findFirst<GeneralBank>(
        'generalBank',
        { id, isDeleted: false }
      );

      if (!generalBank) {
        this.logger.warn(
          { action: 'GET_BANK_NOT_FOUND', bankId: id },
          `Bank with ID ${id} not found`
        );
        await this.auditHelper.log({
          // entityTypeId: await this.entityTypeService.getEntityTypeId('generalBank'),
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'master-service',
          severity: 'WARN',
          metadata: { message: 'Bank not found' },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        });
        return ResponseFactory.notFound(ResponseMessages.GENERALBANK.NOT_FOUND);
      }
      this.logger.info(
        { action: 'GET_BANK_SUCCESS', bankId: id },
        'Bank retrieved successfully'
      );

      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalBank'),
        entityId: id,
        actionDesc: 'VIEW',
        sourceService: 'master-service',
        severity: 'INFO',
        fullAfterData: generalBank,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      return generalBank;
    } catch (error) {
      this.logger.error(
        { action: 'GET_BANK_ERROR', bankId: id, error: error.message, stack: error.stack },
        'Error occurred while fetching bank'
      );
      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalBank'),
        entityId: id,
        actionDesc: 'VIEW',
        sourceService: 'master-service',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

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

      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalBank'),
        entityId: id,
        actionDesc: 'UPDATE',
        sourceService: 'master-service',
        severity: 'WARN',
        metadata: { message: 'Bank not found' },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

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
      // entityTypeId: await this.entityTypeService.getEntityTypeId('generalBank'),
      entityId: id,
      actionDesc: 'UPDATE',
      sourceService: 'master-service',
      severity: 'INFO',
      fullBeforeData: existing,
      fullAfterData: updatedBank,
      requestId: meta?.requestId,
      correlationId: meta?.correlationId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return updatedBank;
  } catch (error) {
    this.logger.error(
      { action: 'UPDATE_BANK_ERROR', bankId: id, error: error.message, stack: error.stack },
      'Error occurred while updating bank'
    );

    await this.auditHelper.log({
      // entityTypeId: await this.entityTypeService.getEntityTypeId('generalBank'),
      entityId: id,
      actionDesc: 'UPDATE_ERROR',
      sourceService: 'master-service',
      severity: 'ERROR',
      metadata: { error: error.message, stack: error.stack },
      requestId: meta?.requestId,
      correlationId: meta?.correlationId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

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
  }) {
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

    return {
      items,
      totalItems,
      currentPage: payload.page,
      totalPages: Math.ceil(totalItems / payload.limit),
    };
  }




  async deleteGeneralBank(ids: string[] | string,meta?: any) {
    const idArray = Array.isArray(ids) ? ids.filter(Boolean) : [ids].filter(Boolean);

    const existingBanks = await this.repo.findAll<GeneralBank>('generalBank', {
      where: { id: { in: idArray }, isDeleted: false },
    });

    if (!existingBanks.length) {
      this.logger.warn(
        { action: 'DELETE_BANK_NOT_FOUND', bankIds: idArray },
        'No active banks found for the given IDs'
      );
      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalBank'),
        actionDesc: 'DELETE',
        sourceService: 'master-service',
        severity: 'WARN',
        metadata: { message: 'No active banks found', bankIds: idArray },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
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
      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalBank'),
        entityId: notFoundIds.join(','),
        actionDesc: 'DELETE_PARTIAL',
        sourceService: 'master-service',
        severity: 'WARN',
        metadata: { message: 'Some banks not found', notFoundIds },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      return ResponseFactory.notFound(
        `Banks with IDs ${notFoundIds.join(', ')} not found or already deleted`,
      );
    }

    await this.repo.updateMany(
      'generalBank',
      { id: { in: foundIds } },
      { isDeleted: true, updatedAt: new Date() },
    );

 this.logger.info(
      { action: 'DELETE_BANK_SUCCESS', deletedIds: foundIds },
      'Banks deleted successfully'
    );

    await this.auditHelper.log({
      // entityTypeId: await this.entityTypeService.getEntityTypeId('generalBank'),
      entityId: foundIds.join(','),
      actionDesc: 'DELETE',
      sourceService: 'master-service',
      severity: 'INFO',
      metadata: { deletedIds: foundIds },
      requestId: meta?.requestId,
      correlationId: meta?.correlationId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });
  }


}
