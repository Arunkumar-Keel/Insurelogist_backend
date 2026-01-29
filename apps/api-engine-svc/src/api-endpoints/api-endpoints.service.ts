import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import type { Logger } from 'pino';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import { CreateApiEndPointDto, UpdateApiEndPointDto } from './dto/api-endpoint.dto';
import { ApiEndPoint, ApiEndPointRelation } from './interface/api-endpoints.interface';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { ApiEngineKeyValueStore } from '../api-engine-key-value-store/interface/api-engine-key-value-store.interface';

@Injectable()
export class ApiEndpointsService {
  constructor(private readonly prisma: PrismaService,
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,

  ) { }

  private mapApiEndpoint(item: any) {
    return {
      id: item?.id,
      apiRegistryId: item?.apiRegistryId,
      environmentId: item?.environmentId,
      operationCode: item?.operationCode,
      endpointUrl: item?.endpointUrl,
      protocolId: item?.protocolId,
      wsdlUrl: item?.wsdlUrl,
      graphqlSchemaLocation: item?.graphqlSchemaLocation,
      openapiSpecUrl: item?.openapiSpecUrl,
      webhookUrl: item?.webhookUrl,
      isActive: item?.isActive,
      operationsConfig: item?.operationsConfig,
      timeoutMs: item?.timeoutMs,
      authConfig: item?.authConfig,
      authTypeId: item?.authTypeId,
      rateLimitConfig: item?.rateLimitConfig,
      retryPolicy: item?.retryPolicy,
      apiRegistry: item?.apiRegistry
        ? {
          id: item?.apiRegistry?.id,
          name: item?.apiRegistry?.name,
          code: item?.apiRegistry?.code,
        }
        : null,
      protocol: item?.protocol
        ? {
          id: item?.protocol?.id,
          keyName: item?.protocol?.keyName,
        }
        : null,

      environment: item?.environment
        ? {
          id: item?.environment?.id,
          keyName: item?.environment?.keyName,
        }
        : null,

      authType: item?.authType
        ? {
          id: item?.authType?.id,
          keyName: item?.authType?.keyName,
        }
        : null,
       createdAt:item?.createdAt,
       updatedAt:item?.updatedAt,
    }

  }


  async createApiEndpoint(payload: { meta?: any } & CreateApiEndPointDto): Promise<any> {
    const { meta, ...dto } = payload;
    try {
      const registryExists = await this.repo.findFirst('apiRegistry', { id: dto.apiRegistryId, isDeleted: false });
      if (!registryExists) {
        this.logger.warn(`apiRegistry not found for apiRegistryId: ${dto.apiRegistryId}`);

        return ResponseFactory.notFound(ResponseMessages.API_REGISTRY.NOT_FOUND);
      }
      // Validate protocolId
      if (dto.protocolId) {
        const protocol = await this.repo.findFirst<ApiEngineKeyValueStore>(
          'apiEngineKeyValueStore',
          { id: dto.protocolId, isDeleted: false }
        );

        if (!protocol) {
          return ResponseFactory.notFound(ResponseMessages.API_ENDPOINT.PROTOCOL_NOT_FOUND);
        }
      }

      // Validate environmentId
      if (dto.environmentId) {
        const environment = await this.repo.findFirst<ApiEngineKeyValueStore>(
          'apiEngineKeyValueStore',
          { id: dto.environmentId, isDeleted: false }
        );

        if (!environment) {
          return ResponseFactory.notFound(ResponseMessages.API_ENDPOINT.ENVIRONMENT_NOT_FOUND);
        }
      }

      // Validate authTypeId
      if (dto.authTypeId) {
        const authType = await this.repo.findFirst<ApiEngineKeyValueStore>(
          'apiEngineKeyValueStore',
          { id: dto.authTypeId, isDeleted: false }
        );

        if (!authType) {
          return ResponseFactory.notFound(ResponseMessages.API_ENDPOINT.AUTH_TYPE_NOT_FOUND);
        }
      }

      const endpointExists = await this.repo.findFirst('apiEndpoint', {
        apiRegistryId: dto.apiRegistryId,
        environmentId: dto.environmentId,
        protocolId: dto.protocolId,
        isDeleted: false,
      });

      if (endpointExists) {
        this.logger.warn(`ApiEndpoint already exists for apiRegistryId: ${dto.apiRegistryId}, environment: ${dto.environmentId}, protocol: ${dto.protocolId}`);
        return ResponseFactory.conflict(ResponseMessages.API_ENDPOINT.ALREADY_EXISTS);
      }


      const newApiEndPoint = await this.repo.create<ApiEndPoint, Partial<ApiEndPoint>>(
        'apiEndpoint',
        {
          apiRegistryId: dto.apiRegistryId,
          environmentId: dto.environmentId,
          endpointUrl: dto.endpointUrl,
          protocolId: dto.protocolId,
          wsdlUrl: dto.wsdlUrl,
          graphqlSchemaLocation: dto.graphqlSchemaLocation,
          openapiSpecUrl: dto.openapiSpecUrl,
          webhookUrl: dto.webhookUrl,
          operationsConfig: dto.operationsConfig,
          authTypeId: dto.authTypeId,
          authConfig: dto.authConfig,
          timeoutMs: dto.timeoutMs,
          rateLimitConfig: dto.rateLimitConfig,
          retryPolicy: dto.retryPolicy,
          isActive: dto.isActive ?? true,
          createdBy: meta?.createdBy
        },
      );

      this.logger.info(`Api EndPoints created successfully: ${newApiEndPoint.id}`);
      await this.auditHelper.log({
        entityTypeId: 'apiEndpoint',
        entityId: newApiEndPoint.id,
        actionDesc: 'CREATE',
        sourceService: 'api-engine-svc',
        severity: 'INFO',
        deltaData: newApiEndPoint,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => console.error('Audit log failed', err));
      const mappedApiEndPoint = this.mapApiEndpoint(newApiEndPoint);

      return mappedApiEndPoint;
    } catch (error) {
      this.logger.error({ action: 'CREATE_API_ENDPOINT_ERROR', error: error.message, stack: error.stack });

      await this.auditHelper.log({
        entityTypeId: 'apiEndpoint',
        actionDesc: 'CREATE',
        sourceService: 'api-engine-svc',
        severity: 'ERROR',
        fullBeforeData: null,
        fullAfterData: null,
        requestId: meta?.requestId,
        metadata: { error: error.message, stack: error.stack },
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

  async getApiEndPoint(id: string, meta?: any) {
    try {
      const apipoint = await this.repo.findActiveById<ApiEndPointRelation>(
        'apiEndpoint',
        id,
        undefined,
        {
          apiRegistry: true,
          environment: true,
          protocol: true,
          authType: true,

        }
      );

      if (!apipoint) {
        this.logger.warn(`ApiEndpoint not found for id: ${id}`);
        return ResponseFactory.notFound(ResponseMessages.API_ENDPOINT.NOT_FOUND)

      }
      if (
        apipoint.apiRegistry?.isDeleted ||
        apipoint.environment?.isDeleted ||
        apipoint.protocol?.isDeleted ||
        apipoint.authType?.isDeleted

      ) {
        return ResponseFactory.notFound(ResponseMessages.API_ENDPOINT.NOT_FOUND)

      }
      const mappedApiEndPoint = this.mapApiEndpoint(apipoint);

      await this.auditHelper.log({
        entityTypeId: 'apiEndpoint',
        entityId: apipoint.id,
        actionDesc: 'VIEW',
        sourceService: 'api-engine-svc',
        severity: 'INFO',
        fullBeforeData: null,
        deltaData: apipoint,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => console.error('Audit log failed', err));
      this.logger.info(`ApiEndpoint fetched successfully: ${apipoint.id}`);
      return mappedApiEndPoint;
    } catch (error) {
      this.logger.error({ action: 'GET_API_ENDPOINT_ERROR', error: error.message, stack: error.stack });

      await this.auditHelper.log({
        entityTypeId: 'apiEndpoint',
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

      throw error;
    }
  }

  async updateApiEndpoint(id: string, dto: UpdateApiEndPointDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<ApiEndPoint>(
        'apiEndpoint',
        { id, isDeleted: false }
      );

      if (!existing) {
        this.logger.warn(`ApiEndpoint not found for id: ${id}`);
        return ResponseFactory.notFound(ResponseMessages.API_ENDPOINT.NOT_FOUND);
      }

      if (dto.apiRegistryId && dto.apiRegistryId !== existing.apiRegistryId) {
        const registryExists = await this.repo.findFirst('apiRegistry', {
          id: dto.apiRegistryId,
          isDeleted: false,
        });
        if (!registryExists) {
          this.logger.warn(`Invalid apiRegistryId: ${dto.apiRegistryId}`);
          return ResponseFactory.notFound(ResponseMessages.API_REGISTRY.NOT_FOUND);
        }
      }
      if (dto.environmentId && dto.environmentId !== existing.environmentId) {
        const environment = await this.repo.findFirst<ApiEngineKeyValueStore>(
          'apiEngineKeyValueStore',
          { id: dto.environmentId, isDeleted: false }
        );
        if (!environment) {
          this.logger.warn(`Invalid environmentId: ${dto.environmentId}`);
          return ResponseFactory.notFound(ResponseMessages.API_ENDPOINT.ENVIRONMENT_NOT_FOUND);
        }
      }

      if (dto.protocolId && dto.protocolId !== existing.protocolId) {
        const protocol = await this.repo.findFirst<ApiEngineKeyValueStore>(
          'apiEngineKeyValueStore',
          { id: dto.protocolId, isDeleted: false }
        );
        if (!protocol) {
          this.logger.warn(`Invalid protocolId: ${dto.protocolId}`);
          return ResponseFactory.notFound(ResponseMessages.API_ENDPOINT.PROTOCOL_NOT_FOUND);
        }
      }

      if (dto.authTypeId && dto.authTypeId !== existing.authTypeId) {
        const authType = await this.repo.findFirst<ApiEngineKeyValueStore>(
          'apiEngineKeyValueStore',
          { id: dto.authTypeId, isDeleted: false }
        );
        if (!authType) {
          this.logger.warn(`Invalid authTypeId: ${dto.authTypeId}`);
          return ResponseFactory.notFound(ResponseMessages.API_ENDPOINT.AUTH_TYPE_NOT_FOUND);
        }
      }
      if (dto.apiRegistryId || dto.environmentId || dto.protocolId) {
        const duplicate = await this.repo.findFirst<ApiEndPoint>(
          'apiEndpoint',
          {
            apiRegistryId: dto.apiRegistryId ?? existing.apiRegistryId,
            environmentId: dto.environmentId ?? existing.environmentId,
            protocolId: dto.protocolId ?? existing.protocolId,
            isDeleted: false,
          }
        );

        if (duplicate && duplicate.id !== id) {
          this.logger.warn(
            `Duplicate ApiEndpoint found for apiRegistryId: ${dto.apiRegistryId ?? existing.apiRegistryId}, environment: ${dto.environmentId ?? existing.environmentId}, protocol: ${dto.protocolId ?? existing.protocolId}`
          );
          return ResponseFactory.conflict(ResponseMessages.API_ENDPOINT.ALREADY_EXISTS);
        }
      }

      const updated = await this.repo.update<ApiEndPoint, Partial<ApiEndPoint>>(
        'apiEndpoint',
        { id },
        { ...dto, updatedBy: meta?.updatedBy }
      );

      this.logger.info(`ApiEndpoint updated successfully: ${id}`);

      await this.auditHelper.log({
        entityTypeId: 'apiEndpoint',
        entityId: id,
        actionDesc: 'UPDATE',
        sourceService: 'api-engine-svc',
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
      }).catch(err => this.logger.error('Audit log failed', err));
      const mappedApiEndPoint = this.mapApiEndpoint(updated);

      return mappedApiEndPoint;
    } catch (error) {
      this.logger.error(
        { action: 'UPDATE_API_ENDPOINT_ERROR', error: error.message, stack: error.stack },
        'Error while updating ApiEndpoint'
      );

      await this.auditHelper.log({
        entityTypeId: 'apiEndpoint',
        actionDesc: 'UPDATE',
        sourceService: 'api-engine-svc',
        severity: 'ERROR',
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        metadata: { error: error.message, stack: error.stack },
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error('Audit log failed', err));

      throw error;
    }
  }

  async deleteApiEndPoint(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : [ids].filter(Boolean);

      // Fetch existing API endpoints
      const existingApiEndPoints = await this.repo.findAll<ApiEndPoint>('apiEndpoint', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      if (!existingApiEndPoints.length) {
        return ResponseFactory.notFound('API EndPoints not found');
      }

      const foundIds = existingApiEndPoints.map(a => a.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: 'DELETE_API_ENDPOINTS_NOT_FOUND', notFoundIds },
          'Some API EndPoint IDs not found or already deleted'
        );

        return ResponseFactory.notFound(
          `API EndPoints with IDs ${notFoundIds.join(', ')} not found or already deleted.`
        );
      }

      // Use Prisma transaction for atomic deletion
      await this.prisma.$transaction(async (tx) => {
        await tx.apiEndpoint.updateMany({
          where: { id: { in: foundIds } },
          data: { isDeleted: true, deletedAt: new Date(), deletedBy: meta?.createdBy },
        });

        await this.auditHelper.log({
          entityTypeId: 'apiEndpoint',
          entityId: foundIds.join(','),
          actionDesc: 'DELETE',
          sourceService: 'api-engine-svc',
          severity: 'INFO',
          deltaData: { deletedIds: foundIds },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        });
      });

      this.logger.info(
        { action: 'DELETE_APIENDPOINT_SUCCESS', deletedIds: foundIds },
        `Deleted ${foundIds.length} API EndPoints successfully`
      );

    } catch (error) {
      this.logger.error(
        { action: 'DELETE_APIENDPOINT_ERROR', ids, error: error.message, stack: error.stack },
        'Error occurred while deleting API EndPoints'
      );

      await this.auditHelper.log({
        entityTypeId: 'apiEndpoint',
        entityId: Array.isArray(ids) ? ids.join(',') : ids,
        actionDesc: 'DELETE',
        sourceService: 'api-engine-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err =>
        this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
      );

      throw error;
    }
  }

  async listApiEndpoint(pagination: {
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
        page = 0,
        limit = 0,
        filters = {},
        sortBy = 'createdAt',
        sortOrder = 'desc',
        searchTerm,
        dropdown = false,
      } = pagination;
      const { where, orderBy, take, skip, select } = buildQueryOptions({
        entityName: 'apiendpoint',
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
      const finalWhere = {
        ...where,
        apiRegistry: { isDeleted: false },
        environment: { isDeleted: false },
        protocol: { isDeleted: false },
        OR: [
          { authTypeId: null },
          { authType: { isDeleted: false } },
        ],
      };
      const query: any = {
        where: finalWhere,
        orderBy,
        ...(take !== undefined && { take }),
        ...(skip !== undefined && { skip }),
      }; if (select && Object.keys(select).length > 0) query.select = select;
      if (dropdown) {
        if (select && Object.keys(select).length > 0) {
          query.select = select;
        }
      } else {
        query.include = {
          apiRegistry: true,
          environment: true,
          protocol: true,
          authType: true
        };
      }
      const disablePagination = !page || !limit || limit <= 0;
      if (!dropdown && !disablePagination) {
        query.take = take;
        query.skip = skip;
      }


      const [items, total] = await Promise.all([
        this.repo.findAll<any>('apiEndpoint', query),
        this.repo.count<any>('apiEndpoint', finalWhere),
      ]);
      const mappedItems = items?.map(item => this.mapApiEndpoint(item)) ?? [];
      return {
        items: mappedItems,
        total,
        page,
        totalPages: Math.ceil(total / (limit || 1)),
        limit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_API_ENDPOINT_ERROR",
          error: error.message,
          stack: error.stack,
        },
        "Error occurred while listing api endpoint"
      );

      throw error;
    }
  }
}
