import { Inject, Injectable } from '@nestjs/common';
import { CreateBodyStyleDto, UpdateBodyStyleDto } from '../dtos/motor-body-style.dto';
import { ResponseFactory } from '@app/shared';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { MotorBodyStyle } from './interface/body-style.interface';
import { MotorBodyType } from '../body-type/interface/body-type.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
@Injectable()
export class BodyStyleService {
  constructor(
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,
    @Inject('LOGGER') private readonly logger: Logger,
  ) { }

  private bodyStyleResponse(item: any) {
    return {
      id: item?.id,
      name: item.name,
      motorBodyTypeId: item.motorBodyTypeId,
      isActive: item.isActive,
      createdBy: item?.createdBy,
      updatedBy: item?.updatedBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      bodyType: item?.bodyType ? {
        id: item?.bodyType?.id,
        name: item?.bodyType?.name,
        isActive: item?.bodyType?.isActive,
        createdBy: item?.bodyType?.createdBy,
        updatedBy: item?.bodyType?.updatedBy,
        createdAt: item?.bodyType?.createdAt,
        updatedAt: item?.bodyType?.updatedAt,

      } : null
    }
  }

  async createBodyStyle(payload: { meta?: any } & CreateBodyStyleDto) {
    const { meta, ...dto } = payload;
    try {
      const existing = await this.repo.findFirst('motorBodyStyle', {
        name: dto.name,
        motorBodyTypeId: dto.motorBodyTypeId,
        isDeleted: false,
      });

      if (existing) {
        this.logger.warn({
          action: 'CREATE_BODY_STYLE_CONFLICT',
          message: 'BodyStyle already exists for this MotorBodyType',
          name: dto.name,
          motorBodyTypeId: dto.motorBodyTypeId,
        });
        return ResponseFactory.conflict('BodyStyle with this name already exists for the given MotorBodyType.');
      }

      const bodyType = await this.repo.findFirst('motorBodyType', {
        id: dto.motorBodyTypeId,
        isDeleted: false,
      });

      if (!bodyType) {
        this.logger.warn({
          action: 'CREATE_BODY_STYLE_PARENT_NOT_FOUND',
          message: 'Related MotorBodyType not found',
          motorBodyTypeId: dto.motorBodyTypeId,
        });
        return ResponseFactory.notFound('Related MotorBodyType not found.');
      }

      const newBodyStyle = await this.repo.create<MotorBodyStyle, Partial<MotorBodyStyle>>(
        'motorBodyStyle',
        {
          name: dto.name,
          motorBodyTypeId: dto.motorBodyTypeId,
          isActive: dto.isActive ?? true,
          createdBy: meta?.createdBy,
        }
      );

      this.logger.info({
        action: 'CREATE_BODY_STYLE_SUCCESS',
        name: newBodyStyle.name,
        id: newBodyStyle.id,
        motorBodyTypeId: newBodyStyle.motorBodyTypeId,
        user: meta?.userId,
      });
      await this.auditHelper.log({
        entityTypeId: 'motorBodyStyle',
        actionDesc: 'CREATE',
        entityId: newBodyStyle.id,
        sourceService: 'master-management-svc',
        severity: 'INFO',
        deltaData: newBodyStyle,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => console.error('Audit log failed', err));
      return this.bodyStyleResponse(newBodyStyle);
    } catch (error) {
      this.logger.error({
        action: 'CREATE_BODY_STYLE_ERROR',
        message: error.message,
        stack: error.stack,
        name: dto.name,
        motorBodyTypeId: dto.motorBodyTypeId,
      });
      await this.auditHelper.log({
        entityTypeId: 'motorBodyStyle',
        actionDesc: 'CREATE',
        sourceService: 'master-management-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack, name: dto.name },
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

  async getBodyStyle(id: string, meta?: any) {
    try {
      const bodyStyle = await this.repo.findActiveById<MotorBodyStyle>('motorBodyStyle',
        id,
      );

      if (!bodyStyle) {
        this.logger.warn({
          action: 'GET_BODY_STYLE_NOT_FOUND',
          message: 'Active BodyStyle not found or deleted',
          id,
        });
        return ResponseFactory.notFound('Active BodyStyle not found or has been deleted.');
      }

      const bodyType = await this.repo.findFirst<MotorBodyType>('motorBodyType', {
        id: bodyStyle.motorBodyTypeId,
        isDeleted: false,
      });
      this.logger.info({
        action: 'GET_BODY_STYLE_SUCCESS',
        id: bodyStyle.id,
        name: bodyStyle.name,
        motorBodyTypeId: bodyStyle.motorBodyTypeId,
      });
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'motorBodyStyle',
          actionDesc: 'VIEW',
          entityId: bodyStyle.id,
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
      }
      return this.bodyStyleResponse({
        ...bodyStyle,
        bodyType: bodyType ? { id: bodyType.id, name: bodyType.name } : null,
      });
    } catch (error) {
      this.logger.error({
        action: 'GET_BODY_STYLE_ERROR',
        message: error.message,
        stack: error.stack,
        id,
      });
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'motorBodyStyle',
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

  async updateBodyStyle(dto: { id: string } & UpdateBodyStyleDto, meta?: any) {
    const { id, ...updateData } = dto;
    try {
      const existing = await this.repo.findFirst<MotorBodyStyle>('motorBodyStyle', {
        id,
        isDeleted: false,
      });

      if (!existing) {
        this.logger.warn({
          action: 'UPDATE_BODY_STYLE_NOT_FOUND',
          message: 'BodyStyle not found',
          id,
        });
        return ResponseFactory.notFound('BodyStyle not found');
      }

      if (updateData.name && updateData.name !== existing.name) {
        const duplicate = await this.repo.findFirst<MotorBodyStyle>('motorBodyStyle', {
          name: updateData.name,
          isDeleted: false,
        });

        if (duplicate) {
          this.logger.warn({
            action: 'UPDATE_BODY_STYLE_CONFLICT',
            message: 'BodyStyle name already exists',
            name: updateData.name,
          });
          return ResponseFactory.conflict('BodyStyle with this name already exists');
        }
      }

      if (updateData.motorBodyTypeId && updateData.motorBodyTypeId !== existing.motorBodyTypeId) {
        const bodyType = await this.repo.findFirst<MotorBodyType>('motorBodyType', {
          id: updateData.motorBodyTypeId,
          isDeleted: false,
        });

        if (!bodyType) {
          this.logger.warn({
            action: 'UPDATE_BODY_STYLE_PARENT_NOT_FOUND',
            message: 'Related MotorBodyType not found',
            motorBodyTypeId: updateData.motorBodyTypeId,
          });
          return ResponseFactory.notFound('Related MotorBodyType not found');
        }
      }

      const updated = await this.repo.update<MotorBodyStyle, Partial<MotorBodyStyle>>(
        'motorBodyStyle',
        { id },
        {
          ...updateData,
          motorBodyTypeId: updateData.motorBodyTypeId ?? existing.motorBodyTypeId,
          name: updateData.name ?? existing.name,
          isActive: updateData.isActive ?? existing.isActive,
          updatedAt: new Date(),
          updatedBy: meta?.updatedBy
        }
      );
      this.logger.info({
        action: 'UPDATE_BODY_STYLE_SUCCESS',
        id: updated.id,
        name: updated.name,
        motorBodyTypeId: updated.motorBodyTypeId,
      });
      await this.auditHelper.log({
        entityTypeId: 'motorBodyStyle',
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
      return this.bodyStyleResponse(updated);
    }
    catch (error) {
      this.logger.error({
        action: 'UPDATE_BODY_STYLE_ERROR',
        message: error.message,
        stack: error.stack,
        id,
      });

      await this.auditHelper.log({
        entityTypeId: 'motorBodyStyle',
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

  async listBodyStyle(payload: {
    page?: number;
    limit?: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    isActive?: boolean;
    isDeleted?: boolean;
    bodyTypeId?: string;
    dropdown?: boolean;
    createdBy?: string;
    updatedBy?: string;
  }) {
    try {
      const {
        page = 1,
        limit = 10,
        searchTerm,
        sortBy = 'createdAt',
        sortOrder = 'desc',
        isActive,
        isDeleted = false,
        bodyTypeId,
        dropdown = false,
        createdBy,
        updatedBy,
      } = payload;

      const filters: Record<string, any> = { isDeleted };
      if (isActive !== undefined) filters.isActive = isActive;
      if (bodyTypeId) filters.motorBodyTypeId = bodyTypeId;
      if (createdBy) filters.createdBy = createdBy;
      if (updatedBy) filters.updatedBy = updatedBy;

      const queryOptions = buildQueryOptions({
        entityName: 'motorbodystyle',
        filters,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: 'isDeleted',
      });

      const { dropdown: _unused, ...repoQuery } = queryOptions;

      const selectFields = repoQuery.select && Object.keys(repoQuery.select).length > 0
        ? repoQuery.select
        : {
          id: true,
          name: true,
          motorBodyTypeId: true,
          isActive: true,
          isDeleted: true,
          createdBy: true,
          updatedBy: true,
          createdAt: true,
          updatedAt: true,
          bodyType: { select: { id: true, name: true } },
        };

      const [items, totalItems] = await this.repo.runInTransaction(async () => [
        await this.repo.findAll<MotorBodyStyle>('motorBodyStyle', {
          where: repoQuery.where,
          skip: repoQuery.skip,
          take: repoQuery.take,
          orderBy: repoQuery.orderBy,
          select: selectFields,
        }),
        await this.repo.count<MotorBodyStyle>('motorBodyStyle', repoQuery.where),
      ]);
      const formattedItems = items.map(item => this.bodyStyleResponse(item));

      return {
        items: formattedItems,
        totalItems,
        currentPage: page,
        totalPages: Math.ceil(totalItems / limit),
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_GENERAL_BODY_STYLE_ERROR",
          error: error.message,
          stack: error.stack,

        },
        "Error occurred while listing general bodystyle"
      );

      throw error;
    }
  }

  async deleteBodyStyle(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : [ids].filter(Boolean);

      const existing = await this.repo.findAll<MotorBodyStyle>('motorBodyStyle', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map(bs => bs.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: 'DELETE_BODY_TYPE_NOT_FOUND', ids: notFoundIds },
          `Body style(s) not found or already deleted`,
        );
        return ResponseFactory.notFound(
          `Body Style(s) with ID(s) ${notFoundIds.join(', ')} not found or already deleted`
        );
      }
      await this.repo.updateMany(
        'motorBodyStyle',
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
        entityTypeId: 'motorBodyStyle',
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
    } catch (error) {
      this.logger.error(
        { action: 'DELETE_BODYTYPE_ERROR', error: error.message, stack: error.stack },
        'Error occurred while deleting insurer'
      );
      await this.auditHelper.log({
        entityTypeId: 'motorBodyStyle',
        entityId: Array.isArray(ids) ? ids.join(',') : ids,
        actionDesc: 'DELETE',
        sourceService: 'master-management-svc',
        severity: 'ERROR',
        metadata: { error: error.message },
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
