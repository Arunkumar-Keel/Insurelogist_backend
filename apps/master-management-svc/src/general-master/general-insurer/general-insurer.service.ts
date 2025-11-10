import { Inject, Injectable } from '@nestjs/common';
import { CreateInsurerDto, UpdateInsurerDto } from '../../motor-master/dtos/insurer-master.dto';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { PrismaService } from '../../prisma/prisma.service';
import { ResponseFactory } from '@app/shared';
import { GeneralInsurer } from './interface/general-insurer.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';

@Injectable()
export class GeneralInsurerService {
  private readonly repo: RepositoryService;

  constructor(private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {
    this.repo = new RepositoryService(prisma);
  }
  async createInsurerMaster(payload: { meta?: any } & CreateInsurerDto) {
    const { meta, ...dto } = payload;
    try {
      const existing = await this.repo.findFirst('generalInsurer', {
        companyName: dto.companyName,
        isDeleted: false,
      });

      if (existing) {
        this.logger.warn(
          {
            action: 'CREATE_INSURER_DUPLICATE',
            companyName: dto.companyName,
          },
          `Insurer with name "${dto.companyName}" already exists`
        );
        return ResponseFactory.conflict(`Insurer with name "${dto.companyName}" already exists`);
      }

      const newInsurer = await this.repo.create<GeneralInsurer, Partial<GeneralInsurer>>(
        'generalInsurer', {
        companyName: dto.companyName,
        companyCode: dto.companyCode,
        companyType: dto.companyType,
        websiteUrl: dto.websiteUrl,
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true,
        isDeleted: dto.deleted ?? false,
        createdBy: dto.createdBy,
      });
      this.logger.info(
        {
          action: 'CREATE_INSURER_SUCCESS',
          insurerId: newInsurer.id,
        },
        'New insurer created successfully'
      );
      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
        entityId: newInsurer.id,
        actionDesc: 'CREATE',
        sourceService: 'master-service',
        severity: 'INFO',
        fullAfterData: newInsurer,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));
      return newInsurer;
    } catch (error) {
      this.logger.error(
        { action: 'CREATE_INSURER_ERROR', error: error.message },
        'Failed to create insurer',
      );
      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
        actionDesc: 'CREATE',
        sourceService: 'master-service',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }
  }

  async getInsurerMaster(id: string, meta?: any) {
    try {
      const insurer = await this.repo.findFirst('generalInsurer', {
        id,
        isDeleted: false,
      });

      if (!insurer) {
        this.logger.warn(
          { action: 'GET_INSURER_NOT_FOUND', insurerId: id },
          `Insurer with ID ${id} not found`,
        );
        return ResponseFactory.notFound(`Insurer master with ID ${id} not found`);
      }
      this.logger.info(
        { action: 'GET_INSURER_SUCCESS', insurerId: id },
        'Insurer fetched successfully',
      );
      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
        entityId: insurer.id,
        actionDesc: 'VIEW',
        sourceService: 'master-service',
        severity: 'INFO',
        fullAfterData: insurer,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));
      return insurer;
    } catch (error) {
      this.logger.error(
        { action: 'GET_INSURER_ERROR', insurerId: id, error: error.message },
        'Failed to fetch insurer',
      );
      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
        actionDesc: 'VIEW',
        sourceService: 'master-service',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));
      throw error;


    }
  }


  async updateInsurerMaster(dto: { id: string } & UpdateInsurerDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<GeneralInsurer>('generalInsurer', {
        id: dto.id,
        isDeleted: false,
      });

      if (!existing) {
        this.logger.warn(
          { action: 'UPDATE_INSURER_NOT_FOUND', insurerId: dto.id },
          `Insurer with ID ${dto.id} not found`,
        );
        return ResponseFactory.notFound(`Insurer master with ID ${dto.id} not found`);
      }

      const updated = await this.repo.update<GeneralInsurer, Partial<GeneralInsurer>>(
        'generalInsurer',
        { id: dto.id },
        {
          companyName: dto.companyName ?? existing.companyName,
          companyCode: dto.companyCode ?? existing.companyCode,
          companyType: dto.companyType ?? existing.companyType,
          websiteUrl: dto.websiteUrl ?? existing.websiteUrl,
          sortOrder: dto.sortOrder ?? existing.sortOrder,
          isActive: dto.isActive ?? existing.isActive,
          isDeleted: dto.deleted ?? existing.isDeleted,
          updatedBy: dto.updatedBy,
          updatedAt: new Date(),
        }
      );
      this.logger.info(
        { action: 'UPDATE_INSURER_SUCCESS', insurerId: updated.id },
        'Insurer updated successfully',
      );
      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
        entityId: dto.id,
        actionDesc: 'UPDATE',
        sourceService: 'master-service',
        severity: 'INFO',
        fullBeforeData: existing,
        fullAfterData: updated,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));
      return updated;
    }
    catch (error) {
      this.logger.error(
        { action: 'UPDATE_INSURER_ERROR', error: error.message },
        'Failed to update insurer',
      );
      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
        actionDesc: 'UPDATE',
        sourceService: 'master-service',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }
  }

  async listInsurerMaster(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    isActive?: boolean;
    isDeleted: boolean;
    iplIntegrated?: boolean;
    dropdown?: boolean;
  }) {
    const {
      page,
      limit,
      searchTerm,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      isActive,
      isDeleted = false,
      dropdown = false,
    } = filters;

    const enforcedFilters = {
      isDeleted,
      ...(isActive !== undefined && { isActive }),
    };

    const { where, orderBy, take, skip, select } = buildQueryOptions({
      entityName: 'generalInsurer',
      filters: enforcedFilters,
      sortBy,
      sortOrder,
      searchTerm,
      page,
      limit,
      dropdown,
      deletedField: 'isDeleted',
    });

    let items: GeneralInsurer[] = [];
    let total = 0;

    if (dropdown && select) {
      items = await this.repo.findAll<GeneralInsurer>('generalInsurer', {
        where,
        select,
        orderBy,
      });
      total = items.length;
    } else {
      items = await this.repo.findAll<GeneralInsurer>('generalInsurer', {
        where,
        orderBy,
        take,
        skip,
      });
      total = await this.repo.count('generalInsurer', where);
    }

    return {
      items,
      totalItems: total,
      currentPage: dropdown ? 0 : page,
      totalPages: dropdown ? 0 : Math.ceil(total / limit),
    };
  }


  async deleteInsurerMaster(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids.split(',').map(id => id.trim()).filter(Boolean);

      const existing = await this.repo.findAll<GeneralInsurer>('generalInsurer', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map(insurer => insurer.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: 'DELETE_INSURER_NOT_FOUND', ids: notFoundIds },
          `Insurer(s) not found or already deleted`,
        );
        return ResponseFactory.notFound(
          `Insurer(s) with ID(s) ${notFoundIds.join(', ')} not found or already deleted`
        );
      }

      await Promise.all(
        foundIds.map(id =>
          this.repo.update<GeneralInsurer, Partial<GeneralInsurer>>(
            'generalInsurer',
            { id },
            { isDeleted: true, updatedAt: new Date() }
          )
        )
      );
      this.logger.info(
        { action: 'DELETE_INSURER_SUCCESS', ids: foundIds },
        'Insurer(s) marked as deleted successfully',
      );
      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
        entityId: foundIds.join(','),
        actionDesc: 'DELETE',
        sourceService: 'master-service',
        severity: 'INFO',
        metadata: { deletedIds: foundIds },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));
    } catch (error) {
      this.logger.error(
        { action: 'DELETE_INSURER_ERROR', error: error.message, stack: error.stack },
        'Error occurred while deleting insurer'
      );
      await this.auditHelper.log({
        actionDesc: 'DELETE',
        sourceService: 'master-service',
        severity: 'ERROR',
        metadata: { error: error.message },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));
      throw error;
    }
  }

}
