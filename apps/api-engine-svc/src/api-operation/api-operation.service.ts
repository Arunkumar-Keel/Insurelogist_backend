import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
import { CreateApiOperationDto, UpdateApiOperationDto } from './dto/api-operation.dto';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { ApiOperationRelation, ApiOperationValue } from './interface/api-operation.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { log } from 'console';

@Injectable()
export class ApiOperationService {
  constructor(
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,

  ) { }

  private mapApiOperation(item: any) {
    if (!item) return null;

    return {
      id: item?.id,
      apiRegistryId: item?.apiRegistryId,
      apiEndpointId: item?.apiEndpointId,
      operationCode: item?.operationCode,
      apiCategoryId: item.apiCategoryId,
      apiRegistry: item.apiRegistry
        ? { id: item?.apiRegistry.id, name: item?.apiRegistry.name, code: item.apiRegistry?.code, iRegistryId: item?.apiRegistry?.iRegistryId }
        : null,
      endpoint: item.endpoint
        ? { id: item.endpoint.id, endpointUrl: item.endpoint.endpointUrl }
        : null,
      apiCategory: item.apiCategory
        ? { id: item.apiCategory.id, keyName: item.apiCategory.keyName, code: item.apiCategory.code }
        : null,
      protocolId: item?.protocolId,
      httpMethodId: item?.httpMethodId,
      pathTemplate: item.pathTemplate,
      graphqlOperationTypeId: item?.graphqlOperationTypeId,
      soapAction: item.soapAction,
      version: item.version,
      isActive: item.isActive,
      requestSchemaId: item?.requestSchemaId,
      responseSchemaId: item?.responseSchemaId,
      notificationSchemaId: item?.notificationSchemaId,
      headersConfig: item.headersConfig ? JSON.stringify(item.headersConfig) : null,
      reqTemplate: item.reqTemplate,
      requiresEncryption: item.requiresEncryption,
      encryptionLayers: item.encryptionLayers ? (typeof item.encryptionLayers === 'object' ? JSON.stringify(item.encryptionLayers) : String(item.encryptionLayers)) : null,


      httpMethod: item.httpMethod
        ? { id: item.httpMethod.id, keyName: item.httpMethod.keyName }
        : null,
      protocol: item.protocol
        ? { id: item.protocol.id, keyName: item.protocol.keyName }
        : null,
      graphqlOperationType: item.graphqlOperationType
        ? { id: item.graphqlOperationType.id, keyName: item.graphqlOperationType.keyName }
        : null,
    };
  }

  async createApiOperation(payload: { meta?: any } & CreateApiOperationDto): Promise<any> {
    const { meta, ...dto } = payload;
    try {
      const registryExists = await this.repo.findFirst('apiRegistry', { id: dto.apiRegistryId, isDeleted: false });
      if (!registryExists) {
        this.logger.warn(`apiRegistry not found for apiRegistryId: ${dto.apiRegistryId}`);

        return ResponseFactory.notFound(ResponseMessages.API_REGISTRY.NOT_FOUND);
      }
      const endpointsExists = await this.repo.findFirst('apiEndpoint', { id: dto.apiEndpointId, isDeleted: false });
      if (!endpointsExists) {
        this.logger.warn(`apiEndpoint not found for apiEndpointID: ${dto.apiEndpointId}`);

        return ResponseFactory.notFound(ResponseMessages.API_ENDPOINT.NOT_FOUND);
      }
      const endcategoryExists = await this.repo.findFirst('apiEngineKeyValueStore', { id: dto.apiCategoryId, isDeleted: false });
      if (!endcategoryExists) {
        this.logger.warn(`apiCategoryId not found for ApioperationID: ${dto.apiCategoryId}`);

        return ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND);
      }
      if (dto.protocolId) {
        const protocol = await this.repo.findFirst('apiEngineKeyValueStore', { id: dto.protocolId, isDeleted: false });
        if (!protocol) {
          this.logger.warn(`Invalid protocolId: ${dto.protocolId}`);
          return ResponseFactory.notFound(ResponseMessages.API_ENDPOINT.PROTOCOL_NOT_FOUND);
        }
      }

      if (dto.httpMethodId) {
        const httpMethod = await this.repo.findFirst('apiEngineKeyValueStore', { id: dto.httpMethodId, isDeleted: false });
        if (!httpMethod) {
          this.logger.warn(`Invalid httpMethodId: ${dto.httpMethodId}`);
          return ResponseFactory.notFound(ResponseMessages.API_OPERATION.HTTP_METHOD_NOT_FOUND);
        }
      }

      if (dto.graphqlOperationTypeId) {
        const graphqlOp = await this.repo.findFirst('apiEngineKeyValueStore', { id: dto.graphqlOperationTypeId, isDeleted: false });
        if (!graphqlOp) {
          this.logger.warn(`Invalid graphqlOperationTypeId: ${dto.graphqlOperationTypeId}`);
          return ResponseFactory.notFound(ResponseMessages.API_OPERATION.GRAPHQL_TYPE_NOT_FOUND);
        }
      }
      const endoperationExists = await this.repo.findFirst('apiOperation', {
        apiRegistryId: dto.apiRegistryId,
        apiEndpointId: dto.apiEndpointId,
        operationCode: dto.operationCode,
        protocolId: dto.protocolId,
        version: dto.version,
        isDeleted: false,
      });


      if (endoperationExists) {
        this.logger.warn(`ApiOperation already exists for apiRegistryId: ${dto.apiRegistryId}, apiEndpoint: ${dto.apiEndpointId}, operationCode: ${dto.operationCode},protocol: ${dto.protocolId},version: ${dto.version}`);
        return ResponseFactory.conflict(ResponseMessages.API_OPERATION.ALREADY_EXISTS);
      }


      const newApiOperation = await this.repo.create<ApiOperationValue, Partial<ApiOperationValue>>(
        'apiOperation',
        {
          apiRegistryId: dto.apiRegistryId,
          apiEndpointId: dto.apiEndpointId,
          operationCode: dto.operationCode,
          apiCategoryId: dto.apiCategoryId,
          protocolId: dto.protocolId,
          httpMethodId: dto.httpMethodId,
          graphqlOperationTypeId: dto.graphqlOperationTypeId,
          soapAction: dto.soapAction,
          pathTemplate: dto.pathTemplate,
          requestSchemaId: dto.requestSchemaId,
          responseSchemaId: dto.responseSchemaId,
          notificationSchemaId: dto.notificationSchemaId,
          headersConfig: dto.headersConfig,
          reqTemplate: dto.reqTemplate,
          version: dto.version,
          isActive: dto.isActive ?? true,
          createdBy: meta?.createdBy
        },
      );

      this.logger.info(`Api EndPoints created successfully: ${newApiOperation.id}`);
      await this.auditHelper.log({
        entityTypeId: 'apiOperation',
        entityId: newApiOperation.id,
        actionDesc: 'CREATE',
        sourceService: 'api-engine-svc',
        severity: 'INFO',
        fullBeforeData: null,
        deltaData: newApiOperation,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));
      const mappedApiOperation = this.mapApiOperation(newApiOperation);

      return mappedApiOperation;
    } catch (error) {
      this.logger.error({ action: 'CREATE_API_ENDPOINT_ERROR', error: error.message, stack: error.stack });

      await this.auditHelper.log({
        entityTypeId: 'apiOperation',
        actionDesc: 'CREATE',
        sourceService: 'api-engine-svc',
        severity: 'ERROR',
        fullBeforeData: null,
        fullAfterData: null,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        metadata: { error: error.message, stack: error.stack },
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => console.error('Audit log failed', err));


      throw error;
    }
  }

  async getApiOperation(id: string, meta?: any) {

    console.log('hey im thereeeeeeeeeeee', id, meta);
    
    try {
      const apiOperation = await this.repo.findActiveById<ApiOperationRelation>(
        'apiOperation',
        id,
        undefined,
        {
          apiRegistry: true,
          endpoint: {
            include: {
              apiRegistry: true,
            }
          }, apiCategory: true,
          httpMethod: true,
          protocol: true,
          graphqlOperationType: true,
          requestSchema: true,
          responseSchema: true,
          notificationSchema: true
        }
      );
      if (!apiOperation) {
        this.logger.warn(`ApiOperation not found for id: ${id}`);
        return ResponseFactory.notFound(ResponseMessages.API_OPERATION.NOT_FOUND)

      }
      const relatedDeleted = [
        apiOperation.apiRegistry,
        apiOperation.endpoint,
        apiOperation.protocol,
        apiOperation.apiCategory,
        apiOperation.httpMethod,
        apiOperation.graphqlOperationType,
        apiOperation.requestSchema,
        apiOperation.responseSchema,
        apiOperation.notificationSchema,
      ].some(rel => rel?.isDeleted);

      if (relatedDeleted) {
        return ResponseFactory.notFound(ResponseMessages.API_OPERATION.NOT_FOUND);
      }
      const mappedApiOperation = this.mapApiOperation(apiOperation);
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'apiOperation',
          entityId: apiOperation.id,
          actionDesc: 'VIEW',
          sourceService: 'api-engine-svc',
          severity: 'INFO',
          fullBeforeData: null,
          deltaData: apiOperation,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',

        }).catch(err => console.error('Audit log failed', err));
      } this.logger.info(`ApiOperation fetched successfully: ${apiOperation.id}`);

      return mappedApiOperation;
    } catch (error) {
      this.logger.error({ action: 'GET_API_OPERATION_ERROR', error: error.message, stack: error.stack });
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'apiOperation',
          actionDesc: 'VIEW',
          sourceService: 'api-engine-svc',
          severity: 'ERROR',
          fullBeforeData: null,
          fullAfterData: null,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          metadata: { error: error.message, stack: error.stack },
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => console.error('Audit log failed', err));
      }
      throw error;
    }
  }

  async getApiOperationSchema(requestSchemaId: string, apiCategoryId: string) {
    try {

      console.log('requestSchemaIdrequestSchemaId', requestSchemaId , 'apiCategoryIdapiCategoryId', apiCategoryId);
      
      const apiOperation = await this.repo.findFirst<ApiOperationValue>(
        'apiOperation',
        { requestSchemaId, apiCategoryId, isDeleted: false },
        undefined,
        {
          apiRegistry: true,
          endpoint: {
            include: {
              apiRegistry: true,
            }
          }, apiCategory: true,
          httpMethod: true,
          protocol: true,
          graphqlOperationType: true,
          requestSchema: true,
          responseSchema: true,
          notificationSchema: true,
        }
      );
      if (!apiOperation) {
        return ResponseFactory.notFound(ResponseMessages.API_OPERATION.NOT_FOUND)

      }


      return this.mapApiOperation(apiOperation);
    } catch (error) {
      this.logger.error({ action: 'GET_API_OPERATION_ERROR', error: error.message, stack: error.stack });



      throw error;
    }
  }

  async getApiOperationResponseSchema(responseSchemaId: string, apiCategoryId: string) {
    try {
      const apiOperation = await this.repo.findFirst<ApiOperationValue>(
        'apiOperation',
        { responseSchemaId, apiCategoryId, isDeleted: false },
        undefined,
        {
          apiRegistry: true,
          endpoint: {
            include: {
              apiRegistry: true,
            }
          }, apiCategory: true,
          httpMethod: true,
          protocol: true,
          graphqlOperationType: true
        }
      );
      if (!apiOperation) {
        return ResponseFactory.notFound(ResponseMessages.API_OPERATION.NOT_FOUND)

      }

      return this.mapApiOperation(apiOperation);
    } catch (error) {
      this.logger.error({ action: 'GET_API_OPERATION_ERROR', error: error.message, stack: error.stack });



      throw error;
    }
  }

  async updateApiOperation(
    id: string,
    dto: UpdateApiOperationDto,
    meta?: any
  ) {
    try {
      const existing = await this.repo.findFirst<ApiOperationValue>(
        'apiOperation',
        { id, isDeleted: false }
      );

      if (!existing) {
        this.logger.warn(`ApiOperation not found for id: ${id}`);
        return ResponseFactory.notFound(ResponseMessages.API_OPERATION.NOT_FOUND);
      }

      if (dto.apiRegistryId) {
        const registry = await this.repo.findFirst('apiRegistry', {
          id: dto.apiRegistryId,
          isDeleted: false,
        });
        if (!registry) {
          return ResponseFactory.notFound(ResponseMessages.API_REGISTRY.NOT_FOUND);
        }
      }

      if (dto.apiEndpointId) {
        const endpoint = await this.repo.findFirst('apiEndpoint', {
          id: dto.apiEndpointId,
          isDeleted: false,
        });
        if (!endpoint) {
          return ResponseFactory.notFound(ResponseMessages.API_ENDPOINT.NOT_FOUND);
        }
      }

      if (dto.apiCategoryId) {
        const category = await this.repo.findFirst('apiEngineKeyValueStore', {
          id: dto.apiCategoryId,
          isDeleted: false,
        });
        if (!category) {
          return ResponseFactory.notFound(ResponseMessages.KEY_VALUE.NOT_FOUND);
        }
      }
      if (dto.protocolId) {
        const protocol = await this.repo.findFirst('apiEngineKeyValueStore', {
          id: dto.protocolId,
          isDeleted: false,
        });
        if (!protocol) {
          return ResponseFactory.notFound(ResponseMessages.API_OPERATION.NOT_FOUND);
        }
      }
      if (dto.httpMethodId) {
        const httpMethod = await this.repo.findFirst('apiEngineKeyValueStore', {
          id: dto.httpMethodId,
          isDeleted: false,
        });
        if (!httpMethod) {
          return ResponseFactory.notFound(ResponseMessages.API_OPERATION.HTTP_METHOD_NOT_FOUND);
        }
      }
      if (dto.graphqlOperationTypeId) {
        const graphqlOp = await this.repo.findFirst('apiEngineKeyValueStore', {
          id: dto.graphqlOperationTypeId,
          isDeleted: false,
        });
        if (!graphqlOp) {
          return ResponseFactory.notFound(ResponseMessages.API_OPERATION.GRAPHQL_TYPE_NOT_FOUND);
        }
      }

      if (
        dto.apiRegistryId ||
        dto.apiEndpointId ||
        dto.operationCode ||
        dto.protocolId ||
        dto.version
      ) {
        const duplicate = await this.repo.findFirst('apiOperation', {
          apiRegistryId: dto.apiRegistryId ?? existing.apiRegistryId,
          apiEndpointId: dto.apiEndpointId ?? existing.apiEndpointId,
          operationCode: dto.operationCode ?? existing.operationCode,
          protocolId: dto.protocolId ?? existing.protocolId,
          version: dto.version ?? existing.version,
          isDeleted: false,
          NOT: { id }
        });

        if (duplicate) {
          this.logger.warn(
            `Duplicate ApiOperation exists for registry=${dto.apiRegistryId}, endpoint=${dto.apiEndpointId}, operationCode=${dto.operationCode}`
          );
          return ResponseFactory.conflict(ResponseMessages.API_OPERATION.ALREADY_EXISTS);
        }
      }
      
      const parsedDto: Partial<ApiOperationValue> = {
        ...dto,
        headersConfig:
          typeof dto.headersConfig === 'string'
            ? JSON.parse(dto.headersConfig)
            : dto.headersConfig
      };
   
      const updated = await this.repo.update<ApiOperationValue, Partial<ApiOperationValue>>(
        'apiOperation',
        { id },
        {
          ...parsedDto,
          updatedBy: meta?.updatedBy,
        }
      );

      await this.auditHelper
        .log({
          entityTypeId: 'apiOperation',
          entityId: updated.id,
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
        })
        .catch((err) => console.error('Audit log failed', err));

      this.logger.info(`ApiOperation updated successfully: ${updated.id}`);

      return updated;
    } catch (error) {
      this.logger.error({
        action: 'UPDATE_API_OPERATION_ERROR',
        error: error.message,
        stack: error.stack,
      });

      await this.auditHelper
        .log({
          entityTypeId: 'apiOperation',
          actionDesc: 'UPDATE',
          sourceService: 'api-engine-svc',
          severity: 'ERROR',
          fullBeforeData: null,
          fullAfterData: null,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          metadata: { error: error.message, stack: error.stack },
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error('Audit log failed', err));

      throw error;
    }
  }

  async listApiOperation(pagination: {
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
      } = pagination || {};


      const queryOptions = buildQueryOptions({
        entityName: 'apiOperation',
        filters,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: 'isDeleted',
      }) || {}
      let { where = {}, orderBy, take, skip, select } = queryOptions as any;


      const finalWhere = {
        ...where,
        isDeleted: false,
        apiRegistry: { isDeleted: false },
        endpoint: { isDeleted: false },
        apiCategory: { isDeleted: false },
        protocol: { isDeleted: false },

        AND: [
          { OR: [{ httpMethod: null }, { httpMethod: { isDeleted: false } }] },
          {
            OR: [
              { graphqlOperationType: null },
              { graphqlOperationType: { isDeleted: false } },
            ],
          },
          { OR: [{ requestSchema: null }, { requestSchema: { isDeleted: false } }] },
          { OR: [{ responseSchema: null }, { responseSchema: { isDeleted: false } }] },
          {
            OR: [
              { notificationSchema: null },
              { notificationSchema: { isDeleted: false } },
            ],
          },
        ],
      };

      const query: any = {
        where: finalWhere,
        orderBy,
      };

      if (dropdown) {
        if (select && Object.keys(select).length > 0) {
          query.select = select;
        }
      } else {
        query.include = {
          apiRegistry: true,
          endpoint: { include: { apiRegistry: true } },
          apiCategory: true,
          httpMethod: true,
          protocol: true,
          graphqlOperationType: true,
        };

        query.take = take;
        query.skip = skip;
      }

      const items = await this.repo.findAll<any>('apiOperation', query) || [];
      const total = await this.repo.count<any>('apiOperation', where) || 0;
      const mappedItems = items?.map(item => this.mapApiOperation(item)) ?? [];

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
          action: "LIST_API_OPERATION_ERROR",
          error: error.message,
          stack: error.stack,

        },
        "Error occurred while listing api operation"
      );

      throw error;
    }
  }

  async deleteApiOperation(ids: string[] | string, meta?: any) {
    try {

      const idArray = typeof ids === 'string' ? ids.split(',').map(id => id.trim()).filter(Boolean) : [];
      const existingApiOperation = await this.repo.findAll<ApiOperationValue>('apiOperation', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      if (!existingApiOperation.length) {
        return ResponseFactory.notFound(ResponseMessages.API_OPERATION.NOT_FOUND);
      }

      const foundIds = existingApiOperation.map(a => a.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: 'DELETE_API_OPETRATION_NOT_FOUND', notFoundIds },
          'Some API Operation IDs not found or already deleted'
        );

        return ResponseFactory.notFound(
          `API Operation with IDs ${notFoundIds.join(', ')} not found or already deleted.`
        );
      }

      await this.repo.updateMany(
        'apiOperation',
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        }
      );


      await this.auditHelper.log({
        entityTypeId: 'apiOperation',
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

      this.logger.info(
        { action: 'DELETE_API_OPERATION_SUCCESS', deletedIds: foundIds },
        `Deleted ${foundIds.length} API EndPoints successfully`
      );

    } catch (error) {
      this.logger.error(
        { action: 'DELETE_APIOPERATION_ERROR', ids, error: error.message, stack: error.stack },
        'Error occurred while deleting API Operation'
      );

      await this.auditHelper.log({
        entityTypeId: 'apiOperation',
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


}
