import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { CreateFieldMappingDto, UpdateFieldMappingDto } from './dto/fieldmapping.dto';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
import { FieldMapping } from './interface/fieldmapping.interface';

@Injectable()
export class FieldmappingService {
  private readonly repo: RepositoryService;
  constructor(private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {
    this.repo = new RepositoryService(prisma);
  }


  async createFieldMapping(payload: { meta?: any } & CreateFieldMappingDto) {
    const { meta, ...dto } = payload;
    try {

      const [fieldExists, registryExists, apiCategoryExists, transformFnExists] =
        await Promise.all([
          this.repo.findFirst('fieldDictionary', {
            id: dto.fieldId,
            isDeleted: false,
          }),
          this.repo.findFirst('insurerRegistry', {
            id: dto.iRegistryId,
            isDeleted: false,
          }),
          this.repo.findFirst('apiEngineKeyValueStore', {
            id: dto.apiCategoryId,
          }),
          dto.transformFnId
            ? this.repo.findFirst('transformFnDictionary', {
              id: dto.transformFnId,
            })
            : Promise.resolve(true),
        ]);
      if (dto.dataDirectionId) {
        const dataDirection = await this.repo.findFirst('apiEngineKeyValueStore', { id: dto.dataDirectionId, isDeleted: false });
        if (!dataDirection) {
          this.logger.warn(`Invalid dataDirectionId: ${dto.dataDirectionId}`);
          return ResponseFactory.notFound(ResponseMessages.API_ENDPOINT.DATA_DIRECTION_NOT_FOUND);
        }
      }
      this.logger.debug(
        {
          action: 'FIELD_MAPPING_VALIDATION_SUCCESS',
          fieldExists: !!fieldExists,
          registryExists: !!registryExists,
          apiCategoryExists: !!apiCategoryExists,
          transformFnExists: !!transformFnExists,
        },
        'Validation checks completed',
      );
      if (!fieldExists) {
        this.logger.warn(
          { action: 'FIELD_NOT_FOUND', fieldId: dto.fieldId },
          'Field does not exist',
        );
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_MAPPING.FIELD_NOT_FOUND,
        );
      }

      if (!registryExists) {
        this.logger.warn(
          { action: 'REGISTRY_NOT_FOUND', registryId: dto.iRegistryId },
          'Registry does not exist',
        );
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_MAPPING.REGISTRY_NOT_FOUND,
        );
      }

      if (!apiCategoryExists) {
        this.logger.warn(
          { action: 'API_CATEGORY_NOT_FOUND', apiCategoryId: dto.apiCategoryId },
          'API category does not exist',
        );
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_MAPPING.API_CATEGORY_NOT_FOUND,
        );
      }

      if (dto.transformFnId && !transformFnExists) {
        this.logger.warn(
          {
            action: 'TRANSFORM_FN_NOT_FOUND',
            transformFnId: dto.transformFnId,
          },
          'Transform function not found',
        );
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_MAPPING.TRANSFORM_FN_NOT_FOUND,
        );
      }
      const existing = await this.prisma.fieldMapping.findFirst({
        where: {
          fieldId: dto.fieldId,
          iRegistryId: dto.iRegistryId,
          apiCategoryId: dto.apiCategoryId,
          version: dto.version,
          dataDirectionId: dto.dataDirectionId,
          isDeleted: false,
        },
      });

      if (existing) {
        this.logger.warn(
          {
            action: 'FIELD_MAPPING_DUPLICATE_DETECTED',
            dto,
            existingId: existing.id,
          },
          'Duplicate field mapping found',
        );
        return ResponseFactory.conflict(
          ResponseMessages.FIELD_MAPPING.DUPLICATE_ENTRY,
        );
      }
      const newStore = await this.repo.create<FieldMapping, Partial<FieldMapping>>(
        'fieldMapping',
        {
          fieldId: dto.fieldId,
          iRegistryId: dto.iRegistryId,
          apiCategoryId: dto.apiCategoryId,
          externalFieldPath: dto.externalFieldPath,
          dataDirectionId: dto.dataDirectionId,
          transformFnId: dto.transformFnId,
          mappingConfig: dto.mappingConfig,
          version: dto.version,
          isActive: dto.isActive ?? true,
        },
      );
      this.logger.info(
        {
          action: 'FIELD_MAPPING_CREATED_SUCCESSFULLY',
          id: newStore.id,
          dto,
        },
        'Field mapping created successfully',
      );
      await this.auditHelper
        .log({
          entityId: newStore.id,
          actionDesc: 'CREATE',
          sourceService: 'api-engine-service',
          severity: 'INFO',
          fullAfterData: newStore,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({
            action: 'AUDIT_LOG_FAILED',
            error: err.message,
          }),
        );
      return newStore
    } catch (error) {
      this.logger.error(
        {
          action: 'CREATE_FIELD_MAPPING_ERROR',
          error: error.message,
          stack: error.stack,
          dto,
        },
        'Error occurred while creating Field Dictionary',
      );

      // Error audit log
      await this.auditHelper
        .log({
          actionDesc: 'CREATE',
          sourceService: 'api-engine-service',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({
            action: 'AUDIT_LOG_FAILED',
            error: err.message,
          }),
        );

      throw error;
    }
  }


  async getFieldMapping(id: string, meta?: any) {
    try {

      const field = await this.repo.findFirst<any>('fieldMapping', {
        id,
        isDeleted: false,
      });

      if (!field) {
        this.logger.warn(
          {
            action: 'GET_FIELD_MAPPING_NOT_FOUND',
            fieldId: id,
          },
          'Field Mapping not found',
        );
        return ResponseFactory.notFound(ResponseMessages.FIELD_MAPPING.NOT_FOUND);
      }

      const [
        fieldDictionary,
        insurerRegistry,
        apiCategory,
        transformFns,
        dataDirection,

      ] = await Promise.all([
        field.fieldId
          ? this.repo.findFirst<any>('fieldDictionary', { id: field.fieldId })
          : null,
        field.iRegistryId
          ? this.repo.findFirst<any>('insurerRegistry', { id: field.iRegistryId })
          : null,
        field.apiCategoryId
          ? this.repo.findFirst<any>('apiEngineKeyValueStore', { id: field.apiCategoryId })
          : null,
        field.transformFnId
          ? this.repo.findFirst<any>('transformFnDictionary', { id: field.transformFnId })
          : null,
           field.dataDirectionId
    ? this.repo.findFirst<any>('apiEngineKeyValueStore', { id: field.dataDirectionId })
    : null,
      ]);

      const result = {
        ...field,
        fieldDictionary,
        insurerRegistry,
        apiCategory,
        transformFns,
        dataDirection,

      };
      this.logger.info(
        {
          action: 'GET_FIELD_MAPPING_SUCCESS',
          fieldId: id,
        },
        'Field Mapping fetched successfully',
      );

      await this.auditHelper
        .log({
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'api-engine-service',
          severity: 'INFO',
          fullAfterData: result,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({
            action: 'AUDIT_LOG_FAILED',
            error: err.message,
          }),
        );
      return result

    } catch (error) {
      this.logger.error(
        {
          action: 'GET_FIELD_MAPPING_ERROR',
          fieldId: id,
          error: error.message,
          stack: error.stack,
        },
        'Error occurred while fetching Field Dictionary',
      );

      await this.auditHelper
        .log({
          actionDesc: 'VIEW',
          sourceService: 'api-engine-service',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({
            action: 'AUDIT_LOG_FAILED',
            error: err.message,
          }),
        );

      throw error;
    }
  }
 async getFieldMap(fieldId: string, meta?: any) {
    try {

      const field = await this.repo.findFirst<any>('fieldMapping', {
        fieldId,
        isDeleted: false,
      });
      if (!field) {
        this.logger.warn(
          {
            action: 'GET_FIELD_MAPPING_NOT_FOUND',
            fieldId: fieldId,
          },
          'Field Mapping not found',
        );
        return ResponseFactory.notFound(ResponseMessages.FIELD_MAPPING.NOT_FOUND);
      }

      const [
        fieldDictionary,
        insurerRegistry,
        apiCategory,
        transformFns,
        dataDirection,

      ] = await Promise.all([
        field.fieldId
          ? this.repo.findFirst<any>('fieldDictionary', { id: field.fieldId })
          : null,
        field.iRegistryId
          ? this.repo.findFirst<any>('insurerRegistry', { id: field.iRegistryId })
          : null,
        field.apiCategoryId
          ? this.repo.findFirst<any>('apiEngineKeyValueStore', { id: field.apiCategoryId })
          : null,
        field.transformFnId
          ? this.repo.findFirst<any>('transformFnDictionary', { id: field.transformFnId })
          : null,
           field.dataDirectionId
    ? this.repo.findFirst<any>('apiEngineKeyValueStore', { id: field.dataDirectionId })
    : null,
      ]);

      const result = {
        ...field,
        fieldDictionary,
        insurerRegistry,
        apiCategory,
        transformFns,
        dataDirection,

      };
      this.logger.info(
        {
          action: 'GET_FIELD_MAPPING_SUCCESS',
          fieldId: fieldId,
        },
        'Field Mapping fetched successfully',
      );

      await this.auditHelper
        .log({
          entityId: fieldId,
          actionDesc: 'VIEW',
          sourceService: 'api-engine-service',
          severity: 'INFO',
          fullAfterData: result,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({
            action: 'AUDIT_LOG_FAILED',
            error: err.message,
          }),
        );
      return result

    } catch (error) {
      this.logger.error(
        {
          action: 'GET_FIELD_MAPPING_ERROR',
          fieldId: fieldId,
          error: error.message,
          stack: error.stack,
        },
        'Error occurred while fetching Field Dictionary',
      );

      await this.auditHelper
        .log({
          actionDesc: 'VIEW',
          sourceService: 'api-engine-service',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({
            action: 'AUDIT_LOG_FAILED',
            error: err.message,
          }),
        );

      throw error;
    }
  }

  async updateFieldMapping(id: string, dto: UpdateFieldMappingDto, meta?: any,
  ) {
    try {

      const existing = await this.repo.findFirst<any>('fieldMapping', {
        id,
        isDeleted: false,
      });

      if (!existing) {
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_MAPPING.NOT_FOUND,
        );
      }
      if (dto.dataDirectionId) {
        const dataDirection = await this.repo.findFirst('apiEngineKeyValueStore', { id: dto.dataDirectionId, isDeleted: false });
        if (!dataDirection) {
          this.logger.warn(`Invalid dataDirectionId: ${dto.dataDirectionId}`);
          return ResponseFactory.notFound(ResponseMessages.API_ENDPOINT.DATA_DIRECTION_NOT_FOUND);
        }
      }
      const [fieldExists, registryExists, apiCategoryExists, transformFnExists] =
        await Promise.all([
          dto.fieldId
            ? this.repo.findFirst('fieldDictionary', {
              id: dto.fieldId,
              isDeleted: false,
            })
            : Promise.resolve(true),
          dto.iRegistryId
            ? this.repo.findFirst('insurerRegistry', {
              id: dto.iRegistryId,
              isDeleted: false,
            })
            : Promise.resolve(true),
          dto.apiCategoryId
            ? this.repo.findFirst('apiEngineKeyValueStore', {
              id: dto.apiCategoryId,
            })
            : Promise.resolve(true),
          dto.transformFnId
            ? this.repo.findFirst('transformFnDictionary', {
              id: dto.transformFnId,
            })
            : Promise.resolve(true),
        ]);

      if (dto.fieldId && !fieldExists) {
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_MAPPING.FIELD_NOT_FOUND,
        );
      }

      if (dto.iRegistryId && !registryExists) {
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_MAPPING.REGISTRY_NOT_FOUND,
        );
      }

      if (dto.apiCategoryId && !apiCategoryExists) {
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_MAPPING.API_CATEGORY_NOT_FOUND,
        );
      }

      if (dto.transformFnId && !transformFnExists) {
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_MAPPING.TRANSFORM_FN_NOT_FOUND,
        );
      }

      const updated = await this.repo.update<any, Partial<UpdateFieldMappingDto>>(
        'fieldMapping',
        { id },
        {
          fieldId: dto.fieldId ?? existing.fieldId,
          iRegistryId: dto.iRegistryId ?? existing.iRegistryId,
          apiCategoryId: dto.apiCategoryId ?? existing.apiCategoryId,
          externalFieldPath: dto.externalFieldPath ?? existing.externalFieldPath,
          dataDirectionId: dto.dataDirectionId ?? existing.dataDirection,
          transformFnId: dto.transformFnId ?? existing.transformFnId,
          mappingConfig: dto.mappingConfig ?? existing.mappingConfig,
          version: dto.version ?? existing.version,
          isActive: dto.isActive ?? existing.isActive,

        },
      );

      const [
        fieldDictionary,
        insurerRegistry,
        apiCategory,
        transformFns,
      ] = await Promise.all([
        updated.fieldId
          ? this.repo.findFirst<any>('fieldDictionary', { id: updated.fieldId })
          : null,
        updated.iRegistryId
          ? this.repo.findFirst<any>('insurerRegistry', { id: updated.iRegistryId })
          : null,
        updated.apiCategoryId
          ? this.repo.findFirst<any>('apiEngineKeyValueStore', { id: updated.apiCategoryId })
          : null,
        updated.transformFnId
          ? this.repo.findFirst<any>('transformFnDictionary', { id: updated.transformFnId })
          : null,
      ]);

      const result = {
        ...updated,
        fieldDictionary,
        insurerRegistry,
        apiCategory,
        transformFns,
      };
      await this.auditHelper
        .log({
          entityId: id,
          actionDesc: 'UPDATE',
          sourceService: 'api-engine-service',
          severity: 'INFO',
          fullAfterData: result,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }),
        );

      this.logger.info(
        { action: 'UPDATE_FIELD_MAPPING_SUCCESS', id },
        'Field Mapping updated successfully',
      );

      return result
    } catch (error) {
      this.logger.error(
        {
          action: 'UPDATE_FIELD_MAPPING_ERROR',
          fieldId: id,
          error: error.message,
          stack: error.stack,
        },
        'Error occurred during update',
      );

      await this.auditHelper.log({
        actionDesc: 'UPDATE',
        sourceService: 'api-engine-service',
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

  async deleteFieldMapping(ids: string[] | string, meta?: any) {
    const idArray = Array.isArray(ids)
      ? ids.filter(Boolean)
      : ids.split(',').map(id => id.trim()).filter(Boolean);
    try {
      this.logger.debug(
        { action: 'DELETE_FIELD_MAPPING_REQUEST_RECEIVED', ids: idArray },
        'Delete request received',
      );
      const existing = await this.repo.findAll<any>('fieldMapping', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map(field => field.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          {
            action: 'DELETE_FIELD_MAPPING_NOT_FOUND',
            requestedIds: idArray,
            notFoundIds,
          },
          'Some field mapping entries were not found for deletion',
        );
        return ResponseFactory.notFound(
          `Field Mapping entries with IDs ${notFoundIds.join(', ')} not found or already deleted.`,
        );
      }

      await Promise.all(
        foundIds.map(id =>
          this.repo.update('fieldMapping', { id }, { isDeleted: true, updatedAt: new Date() }),
        ),
      );
      this.logger.info(
        {
          action: 'DELETE_FIELD_MAPPING_SUCCESS',
          deletedIds: foundIds,
        },
        'Field mapping entries deleted successfully',
      );

      // Audit success
      await this.auditHelper
        .log({
          entityId: foundIds.join(','),
          actionDesc: 'DELETE',
          sourceService: 'api-engine-service',
          severity: 'INFO',
          fullAfterData: { deletedIds: foundIds, isDeleted: true },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch(err =>
          this.logger.error({
            action: 'AUDIT_LOG_FAILED',
            error: err.message,
          }),
        );

    } catch (error) {
      this.logger.error(
        {
          action: 'DELETE_FIELD_MAPPING_ERROR',
          ids: idArray,
          error: error.message,
          stack: error.stack,
        },
        'Error occurred while deleting Field Mapping entries',
      );

      await this.auditHelper
        .log({
          actionDesc: 'DELETE',
          sourceService: 'api-engine-service',
          severity: 'ERROR',
          metadata: { ids: idArray, error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch(err =>
          this.logger.error({
            action: 'AUDIT_LOG_FAILED',
            error: err.message,
          }),
        );

      throw error;
    }
  }

  async listFieldMapping(pagination: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    searchTerm?: string;
    dropdown?: boolean;
  }) {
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
      entityName: 'fieldmapping',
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

    const query: any = { where, orderBy };

    if (dropdown) {
      query.select = {
        id: true,
        fieldId: true,
        iRegistryId: true,
        apiCategoryId: true,
        fieldDictionary: {
          select: { id: true, name: true, label: true },
        },
        dataDirection: {
          select: { id: true, keyName: true,  },
        },
        insurerRegistry: {
          select: { id: true, },
        },
        apiCategory: {
          select: { id: true, },
        },
      };
    } else if (select && Object.keys(select).length > 0) {
      query.select = select;
    } else {
      query.include = {
        fieldDictionary: true,
        insurerRegistry: true,
        apiCategory: true,
        transformFns: true,
        dataDirection:true
      };
    }

    if (!dropdown) {
      if (take) query.take = take;
      if (skip) query.skip = skip;
    }

    const [items, total] = await Promise.all([
      this.repo.findAll<any>('fieldMapping', query),
      this.repo.count<any>('fieldMapping', where),
    ]);

    if (dropdown) {
      return {
        items: items.map((i) => ({
          id: i.id,
          fieldId: i.fieldId,
          iRegistryId: i.iRegistryId,
          apiCategoryId: i.apiCategoryId,
          label:
            i.fieldDictionary?.label ||
            i.apiCategory?.name ||
            i.insurerRegistry?.name ||
            i.id,
          name:
            i.fieldDictionary?.name ||
            i.apiCategory?.name ||
            i.insurerRegistry?.name ||
            i.id,
        })),
        total,
        page,
        totalPages: Math.ceil(total / limit),
        limit,
      };
    }
    return {
      items,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      limit,
    };
  }



  async getFieldMappingsForConfig(params: {
    insurerRegistryId: string;
    apiCategoryId: string;
    dataDirection: string;
    isActive: boolean;
    isDeleted: boolean;
  }) {
    const mappings = await this.repo.findAll('fieldMappings', {
      where: {
        insurerRegistryId: params.insurerRegistryId,
        apiCategoryId: params.apiCategoryId,
        dataDirection: params.dataDirection,
        isActive: true,
        isDeleted: false,
      },
      include: {
        fieldDictionary: true,       
        transformFn: true,            
      },
    });
    return { fieldMappings: mappings };
  }


}
