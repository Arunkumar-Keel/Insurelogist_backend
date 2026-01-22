import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
import { ResponseFactory } from '@app/shared';

@Injectable()
export class TransformFnDictionaryService {
  private readonly repo: RepositoryService;
  constructor(private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,

  ) {
    this.repo = new RepositoryService(prisma);
  }

  async getTransformFnDictionary(id: string, meta?: any) {
    try {
      const record = await this.repo.findActiveById<any>('transformFnDictionary',
        id,
      );
      if (!record) {
        this.logger.warn({
          action: 'TRANSFORM_FN_DICTIONARY_NOT_FOUND',
          transformFnDictionaryId: id,
          requestId: meta?.requestId,
        });

        return ResponseFactory.notFound("TransformfnDictionary Not Found");

      }
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'transformFnDictionary',
          entityId: record?.id,
          actionDesc: 'VIEW',
          sourceService: 'api-engine-svc',
          severity: 'INFO',
          fullBeforeData: null,
          deltaData: record,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => console.error('Audit log failed', err));
      }
      this.logger.info({
        action: 'GET_TRANSFORM_FN_DICTIONARY_SUCCESS',
        transformFnDictionaryId: id
      });
      return record;

    } catch (error) {
      this.logger.error(
        {
          action: 'GET_TRANSFORM_FN_DICTIONARY_ERROR',
          transformFnDictionaryId: id,
          message: error.message,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
        },
        error.stack,
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'transformFnDictionary',
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'api-engine-svc',
          severity: 'ERROR',
          fullBeforeData: null,
          fullAfterData: null,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          metadata: { error: error.message, stack: error.stack },
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => console.error('Audit log failed', err));
      }
      throw error;
    }
  }


  async listTransformFnDictionary(pagination: {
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
      } = pagination;

      const { where, orderBy, take, skip, select } = buildQueryOptions({
        entityName: 'transformfndictionary',
        filters,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: 'isDeleted',
      });

      where.isDeleted = false;

      const query: any = {
        where,
        orderBy,
      };

      if (dropdown) {
        if (select && Object.keys(select).length > 0) {
          query.select = select;
        }
      } else {

      }

      const disablePagination = !page || !limit || limit <= 0;
      if (!dropdown && !disablePagination) {
        query.take = take;
        query.skip = skip;
      }

      const [items, total] = await Promise.all([
        this.repo.findAll<any>('transformFnDictionary', query),
        this.repo.count<any>('transformFnDictionary', where),
      ]);

      return {
        items,
        total,
        page,
        totalPages: Math.ceil(total / (limit || 1)),
        limit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_TRANSFORM_FN_DICTIONARY_ERROR",
          error: error.message,
          stack: error.stack,

        },
        "Error occurred while listing transform fn dictionary"
      );

      throw error;
    }
  }


}
