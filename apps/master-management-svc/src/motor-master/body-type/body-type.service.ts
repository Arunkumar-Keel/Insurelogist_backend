import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { CreateBodyTypeDto, UpdateBodyTypeDto } from './dto/body-type.dto';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { MotorBodyType } from './interface/body-type.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
@Injectable()
export class BodyTypeService {
  constructor(
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,
    @Inject('LOGGER') private readonly logger: Logger,
  ) { }

  private bodyTypeResponse(item) {
    return {
      id: item?.id,
      name: item?.name,
      isActive: item?.isActive,
      createdBy: item?.createdBy,
      updatedBy: item?.updatedBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,

    }
  }
  async createBodyType(payload: { meta?: any } & CreateBodyTypeDto) {
    const { meta, ...dto } = payload;
    try {
      const existing = await this.repo.findFirst(
        'motorBodyType',
        { name: dto.name, isDeleted: false }
      );

      if (existing) {
        this.logger.warn({
          action: 'CREATE_BODY_TYPE_CONFLICT',
          message: 'Body Type already exists',
          name: dto.name,
        });
        return ResponseFactory.conflict(
          ResponseMessages.BODY_TYPE.ALREADY_EXISTS
        );
      }
      const newBodyType = await this.repo.create<MotorBodyType, Partial<MotorBodyType>>(
        'motorBodyType',
        {
          name: dto.name,
          isActive: dto.isActive ?? true,
          createdBy: meta?.createdBy,
        }
      );

      this.logger.info({
        action: 'CREATE_BODY_TYPE_SUCCESS',
        name: newBodyType.name,
        id: newBodyType.id,
        user: meta?.userId,
      });
      await this.auditHelper.log({
        entityTypeId: 'motorBodyType',
        entityId: newBodyType.id,
        actionDesc: 'CREATE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        deltaData: newBodyType,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => console.error('Audit log failed', err));

      return this.bodyTypeResponse(newBodyType);

    } catch (error) {
      this.logger.error({
        action: 'CREATE_BODY_TYPE_ERROR',
        message: error.message,
        stack: error.stack,
        user: meta?.userId,
      });
      await this.auditHelper.log({
        entityTypeId: 'motorBodyType',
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
      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }
  }

  async getBodyType(id: string, meta?: any) {
    try {
      const bodyType = await this.repo.findActiveById<MotorBodyType>('motorBodyType',
        id);

      if (!bodyType) {
        this.logger.warn({
          action: 'GET_BODY_TYPE_NOT_FOUND',
          message: `Body Type not found`,
          id,
        });
        ResponseFactory.notFound(ResponseMessages.BODY_TYPE.NOT_FOUND);
      }
      this.logger.info({
        action: 'GET_BODY_TYPE_SUCCESS',
        id: bodyType.id,
        name: bodyType.name,
        user: meta?.userId,
      });
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'motorBodyType',
          actionDesc: 'VIEW',
          entityId: bodyType.id,
          sourceService: 'master-management-svc',
          severity: 'INFO',
          deltaData: bodyType,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => console.error('Audit log failed', err));
      } return this.bodyTypeResponse(bodyType)
    } catch (error) {
      this.logger.error({
        action: 'GET_BODY_TYPE_ERROR',
        message: error.message,
        stack: error.stack,
        id,
      });
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'motorBodyType',
          actionDesc: 'VIEW',
          entityId: id,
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
        }).catch(err => console.error('Audit log failed', err));
      }
      throw error;
    }
  }

  async updateBodyType(id: string, dto: UpdateBodyTypeDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<MotorBodyType>(
        'motorBodyType',
        { id, isDeleted: false }
      );

      if (!existing) {
        this.logger.warn({
          action: 'UPDATE_BODY_TYPE_NOT_FOUND',
          message: `Body Type not found`,
          id,
        });
        ResponseFactory.notFound(ResponseMessages.BODY_TYPE.NOT_FOUND);
      }

      if (dto.name && dto.name !== existing.name) {
        const duplicate = await this.repo.findFirst<MotorBodyType>(
          'motorBodyType',
          { name: dto.name, isDeleted: false }
        );

        if (duplicate) {
          this.logger.warn({
            action: 'UPDATE_BODY_TYPE_CONFLICT',
            message: 'Body Type name already exists',
            name: dto.name,
          });
          ResponseFactory.conflict(ResponseMessages.BODY_TYPE.ALREADY_EXISTS);
        }
      }

      const updated = await this.repo.update<MotorBodyType, Partial<MotorBodyType>>(
        'motorBodyType',
        { id },
        {
          name: dto.name ?? existing.name,
          isActive: dto.isActive ?? existing.isActive,
          updatedAt: new Date(),
          updatedBy: meta?.updatedBy
        }
      );
      this.logger.info({
        action: 'UPDATE_BODY_TYPE_SUCCESS',
        id: updated.id,
        name: updated.name,
      });

      await this.auditHelper.log({
        entityTypeId: 'motorBodyType',
        actionDesc: 'UPDATE',
        entityId: updated.id,
        sourceService: 'master-management-svc',
        severity: 'INFO',
        fullBeforeData: existing,
        fullAfterData: updated,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => console.error('Audit log failed', err));

      return this.bodyTypeResponse(updated)
    } catch (error) {
      this.logger.error({
        action: 'UPDATE_BODY_TYPE_ERROR',
        message: error.message,
        stack: error.stack,
        id,
        user: meta?.userId,
      });
      await this.auditHelper.log({
        entityTypeId: 'motorBodyType',
        actionDesc: 'UPDATE',
        entityId: id,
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
      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }
  }

  async listBodyType(payload: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    try {
      const {
        page = 1,
        limit = 10,
        filters = {},
        sortBy = 'createdAt',
        sortOrder = 'desc',
        searchTerm,
        dropdown = false,
      } = payload;

      const enforcedFilters = { ...filters, isDeleted: false };

      const { where, orderBy, take, skip, select } = buildQueryOptions({
        entityName: 'motorbodytype',
        filters: enforcedFilters,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: 'isDeleted',
      });

      let items: MotorBodyType[] = [];
      let total = 0;

      if (dropdown && select) {
        items = await this.repo.findAll<MotorBodyType>('motorBodyType', {
          where,
          select,
          orderBy,
        });
        total = items.length;
      } else {
        items = await this.repo.findAll<MotorBodyType>('motorBodyType', {
          where,
          orderBy,
          take,
          skip,
        });
        total = await this.repo.count<MotorBodyType>('motorBodyType', where);
      }
      const formattedItems = items.map(item => this.bodyTypeResponse(item));

      return {
        items: formattedItems,
        total,
        currentPage: dropdown ? 0 : page,
        totalPages: dropdown ? 0 : Math.ceil(total / limit),
        limit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_BODY_TYPE_ERROR",
          error: error.message,
          stack: error.stack,

        },
        "Error occurred while listing body type"
      );

      throw error;
    }
  }

  async deleteBodyType(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids.split(',').map(id => id.trim()).filter(Boolean);

      const existing = await this.repo.findAll<MotorBodyType>('motorBodyType', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map((bt) => bt.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: 'DELETE_BODY_TYPE_NOT_FOUND', ids: notFoundIds },
          `Body Type(s) not found or already deleted`,
        );
        ResponseFactory.notFound(
          `Body Type(s) with ID(s) ${notFoundIds.join(', ')} not found or already deleted`
        );
      }


      await this.repo.updateMany(
        'motorBodyType',
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        }
      );
      this.logger.info(
        { action: 'DELETE_BODY_TYPE_SUCCESS', ids: foundIds },
        'body type(s) marked as deleted successfully',
      );
      await this.auditHelper.log({
        entityTypeId: 'motorBodyType',
        entityId: foundIds.join(','),
        actionDesc: 'DELETE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        deltaData: { deletedIds: foundIds },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => console.error('Audit log failed', err));
      return ResponseFactory.success(
        { deletedCount: foundIds.length },
        ResponseMessages.BODY_TYPE.DELETE_SUCCESS
      );
    } catch (error) {
      this.logger.error(
        { action: 'DELETE_BODYTYPE_ERROR', error: error.message, stack: error.stack },
        'Error occurred while deleting insurer'
      );
      await this.auditHelper.log({
        entityTypeId: 'motorBodyType',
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
      }).catch(err => console.error('Audit log failed', err));
      throw error;

    }
  }




}
