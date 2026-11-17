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
import { DynamicGrpcValidationService } from '@app/shared/grpc/validation/dynamic-grpc-validation.service';

@Injectable()
export class FieldmappingService {
  constructor(private readonly prisma: PrismaService,
    private readonly repo: RepositoryService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,

  ) { }

 private async fieldMappingResponse(item) {
  let insurerName: string | null = null;

  if (item?.insurerRegistry?.gInsurerId) {
    insurerName = await this.getInsurerName(
      item.insurerRegistry.gInsurerId
    );
  }
    return {
      id: item?.id,
      fieldId: item?.fieldId,
      iRegistryId: item?.iRegistryId,
      apiCategoryId: item?.apiCategoryId,
      externalFieldPath: item?.externalFieldPath,
      dataDirectionId: item?.dataDirectionId,
      transformFnId: item?.transformFnId,
      mappingConfig: item?.mappingConfig,
      version: item?.version,
      isActive: item?.isActive,
      createdAt: item?.createdAt,
      UpdateLeadAddressDto: item?.UpdateLeadAddressDto,
      fieldDictionary: item?.fieldDictionary ? {
        id: item.fieldDictionary.id,
        name: item.fieldDictionary.name,
        label: item.fieldDictionary.label,
      } : null,
      insurerRegistry: item?.insurerRegistry ? {
        id: item?.insurerRegistry?.id,
        gInsurerId: item?.insurerRegistry?.gInsurerId,
        gInsurerName:insurerName
      } : null,
      apiCategory: item?.apiCategory ? {
        id: item?.apiCategory?.id,
        keyName: item?.apiCategory?.keyName,
      } : null,
      dataDirection: item?.dataDirection ? {
        id: item?.dataDirection?.id,
        keyName: item?.dataDirection?.keyName,
      } : null,
      isExternalOnlyField: item?.isExternalOnlyField,
      gSubProductId: item?.gSubProductId ?? null,
      iPlanVariantId: item?.iPlanVariantId ?? null,
      transformFn:item?.dataDirection ? {
        id: item?.transformFns?.id,
        name: item?.transformFns?.name,
        code: item?.transformFns?.code,
        category:item?.transformFns?.category,

      } : null,

    }
  }
private async getInsurerName(gInsurerId: string): Promise<string | null> {
  try {
    const insurer = await this.grpcValidator.verify(
      'masters',
      'GetInsurer',
      { id: gInsurerId },
      'insurer master',
      { returnData: true }
    );
    return insurer?.companyName || insurer?.data?.companyName || null;
  } catch (err) {
    this.logger.warn(
      { gInsurerId },
      'Failed to fetch insurer name'
    );
    return null;
  }
}

  async createFieldMapping(payload: { meta?: any } & CreateFieldMappingDto) {
    const { meta, ...dto } = payload;
    try {
      const [registryExists, apiCategoryExists, transformFnExists] =
        await Promise.all([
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
        const dataDirection = await this.repo.findFirst(
          'apiEngineKeyValueStore',
          {
            id: dto.dataDirectionId,
            isDeleted: false,
          },
        );

        if (!dataDirection) {
          this.logger.warn(
            { dataDirectionId: dto.dataDirectionId },
            'Invalid dataDirectionId',
          );
          return ResponseFactory.notFound(
            ResponseMessages.API_ENDPOINT.DATA_DIRECTION_NOT_FOUND,
          );
        }
      }

      if (dto.fieldId) {
        const fieldExists = await this.repo.findFirst('fieldDictionary', {
          id: dto.fieldId,
          isDeleted: false,
        });

        if (!fieldExists) {
          this.logger.warn(
            { action: 'FIELD_NOT_FOUND', fieldId: dto.fieldId },
            'Field does not exist',
          );
          return ResponseFactory.notFound(
            ResponseMessages.FIELD_MAPPING.FIELD_NOT_FOUND,
          );
        }
      }

      if (!registryExists) {
        this.logger.warn(
          { registryId: dto.iRegistryId },
          'Registry does not exist',
        );
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_MAPPING.REGISTRY_NOT_FOUND,
        );
      }

      if (!apiCategoryExists) {
        this.logger.warn(
          { apiCategoryId: dto.apiCategoryId },
          'API category does not exist',
        );
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_MAPPING.API_CATEGORY_NOT_FOUND,
        );
      }

      if (dto.transformFnId && !transformFnExists) {
        this.logger.warn(
          { transformFnId: dto.transformFnId },
          'Transform function not found',
        );
        return ResponseFactory.notFound(
          ResponseMessages.FIELD_MAPPING.TRANSFORM_FN_NOT_FOUND,
        );
      }

      const existing = await this.prisma.fieldMapping.findFirst({
        where: {
          iRegistryId: dto.iRegistryId,
          apiCategoryId: dto.apiCategoryId,
          dataDirectionId: dto.dataDirectionId,
          externalFieldPath: dto.externalFieldPath,
          version: dto.version,
          gSubProductId: dto.gSubProductId ?? null,
          iPlanVariantId: dto.iPlanVariantId ?? null,
          isDeleted: false,
        },
      });

      if (existing) {
        this.logger.warn(
          {
            action: 'FIELD_MAPPING_DUPLICATE_DETECTED',
            existingId: existing.id,
            dto,
          },
          'Duplicate field mapping found',
        );
        return ResponseFactory.conflict(
          ResponseMessages.FIELD_MAPPING.DUPLICATE_ENTRY,
        );
      }

      const newStore = await this.repo.create<
        FieldMapping,
        Partial<FieldMapping>
      >('fieldMapping', {
        fieldId: dto.fieldId,
        iRegistryId: dto.iRegistryId,
        apiCategoryId: dto.apiCategoryId,
        externalFieldPath: dto.externalFieldPath,
        dataDirectionId: dto.dataDirectionId,
        transformFnId: dto.transformFnId,
        mappingConfig: dto.mappingConfig,
        version: dto.version,
        isActive: dto.isActive ?? true,
        isExternalOnlyField: dto.isExternalOnlyField ?? false,
        gSubProductId: dto.gSubProductId,
        iPlanVariantId: dto.iPlanVariantId,
      });

      await this.auditHelper
        .log({
          entityTypeId: 'fieldMapping',
          entityId: newStore.id,
          actionDesc: 'CREATE',
          sourceService: 'api-engine-svc',
          severity: 'INFO',
          deltaData: newStore,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({
            action: 'AUDIT_LOG_FAILED',
            error: err.message,
          }),
        );

      this.logger.info(
        {
          action: 'FIELD_MAPPING_CREATED_SUCCESSFULLY',
          id: newStore.id,
        },
        'Field mapping created successfully',
      );

      return this.fieldMappingResponse(newStore);
    } catch (error) {
      this.logger.error(
        {
          action: 'CREATE_FIELD_MAPPING_ERROR',
          error: error.message,
          stack: error.stack,
          dto,
        },
        'Error occurred while creating Field Mapping',
      );

      await this.auditHelper
        .log({
          entityTypeId: 'fieldMapping',
          actionDesc: 'CREATE',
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

      const field = await this.repo.findActiveById<any>('fieldMapping',
        id,

        undefined,
        {
          fieldDictionary: true,
          insurerRegistry: true,
          apiCategory: true,
          transformFns: true,
          dataDirection: true,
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

      if (
        field.fieldDictionary?.isDeleted ||
        field.insurerRegistry?.isDeleted ||
        field.apiCategory?.isDeleted ||
        field.transformFns?.isDeleted ||
        field.dataDirection?.isDeleted


      ) {
        return ResponseFactory.notFound(ResponseMessages.FIELD_MAPPING.NOT_FOUND);
      }



      this.logger.info(
        {
          action: 'GET_FIELD_MAPPING_SUCCESS',
          fieldId: id,
        },
        'Field Mapping fetched successfully',
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'fieldMapping',
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'api-engine-svc',
          severity: 'INFO',
          deltaData: field,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
          .catch((err) =>
            this.logger.error({
              action: 'AUDIT_LOG_FAILED',
              error: err.message,
            }),
          );
      }
      return this.fieldMappingResponse(field);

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
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'fieldMapping',
          entityId: id,
          actionDesc: 'VIEW',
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
        })
          .catch((err) =>
            this.logger.error({
              action: 'AUDIT_LOG_FAILED',
              error: err.message,
            }),
          );
      }
      throw error;
    }
  }

  async getFieldMap(
    iRegistryId: string,
    apiCategoryId: string,
    dataDirectionId?: string,
    gSubProductId?: string,
    iPlanVariantId?: string,
  ) {
    try {
      const whereClause: any = {
        iRegistryId,
        apiCategoryId,
        isDeleted: false,
      };

      // Only filter by dataDirectionId if it is valid and non-empty
      if (dataDirectionId !== undefined && dataDirectionId !== null && dataDirectionId !== "" && dataDirectionId !== "undefined") {
        whereClause.dataDirectionId = dataDirectionId;
      }

      // Only filter by gSubProductId if it's valid
      if (gSubProductId !== undefined && gSubProductId !== null && gSubProductId !== "") {
        whereClause.gSubProductId = gSubProductId;
      }

      if (iPlanVariantId !== undefined && iPlanVariantId !== null && iPlanVariantId !== "") {
        whereClause.iPlanVariantId = iPlanVariantId;
      }

      const fields = await this.repo.findAll<any>('fieldMapping', { where: whereClause });

      if (!fields || fields.length === 0) {
        this.logger.warn(
          { action: 'GET_FIELD_MAPPING_NOT_FOUND', iRegistryId, apiCategoryId, iPlanVariantId },
          'Field mappings not found'
        );
        return ResponseFactory.notFound(ResponseMessages.FIELD_MAPPING.NOT_FOUND);
      }

      this.logger.info(
        { action: 'GET_FIELD_MAPPING_SUCCESS', iRegistryId, apiCategoryId, iPlanVariantId },
        'Field mappings fetched successfully'
      );

      return fields;
    } catch (error) {
      this.logger.error(
        {
          action: 'GET_FIELD_MAPPING_ERROR',
          iRegistryId,
          apiCategoryId,
          error: error.message,
          stack: error.stack,
        },
        'Error occurred while fetching Field Mappings'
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
      const duplicate = await this.repo.findFirst('fieldMapping', {
          id: { not: id },
          iRegistryId: dto.iRegistryId ?? existing.iRegistryId,
          apiCategoryId: dto.apiCategoryId ?? existing.apiCategoryId,
          dataDirectionId: dto.dataDirectionId ?? existing.dataDirectionId,
          externalFieldPath: dto.externalFieldPath ?? existing.externalFieldPath,
          version: dto.version ?? existing.version,
          gSubProductId: dto.gSubProductId !== undefined ? dto.gSubProductId : existing.gSubProductId,
          iPlanVariantId: dto.iPlanVariantId !== undefined ? dto.iPlanVariantId : existing.iPlanVariantId,
          isDeleted: false,
        },
      );

      if (duplicate) {
        return ResponseFactory.conflict(
          'Another field mapping already exists with the same externalFieldPath'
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
          isExternalOnlyField: dto.isExternalOnlyField ?? existing.isExternalOnlyField,
          gSubProductId: dto.gSubProductId !== undefined ? dto.gSubProductId : existing.gSubProductId,
          iPlanVariantId: dto.iPlanVariantId !== undefined ? dto.iPlanVariantId : existing.iPlanVariantId,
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
      let response = this.fieldMappingResponse(result)
      await this.auditHelper
        .log({
          entityTypeId: 'fieldMapping',
          entityId: id,
          actionDesc: 'UPDATE',
          sourceService: 'api-engine-svc',
          severity: 'INFO',
          fullAfterData: result,
          fullBeforeData: existing,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }),
        );

      this.logger.info(
        { action: 'UPDATE_FIELD_MAPPING_SUCCESS', id },
        'Field Mapping updated successfully',
      );

      return response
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
        entityTypeId: 'fieldMapping',
        entityId: id,
        actionDesc: 'UPDATE',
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
          entityTypeId: 'fieldMapping',
          entityId: foundIds.join(','),
          actionDesc: 'DELETE',
          sourceService: 'api-engine-svc',
          severity: 'INFO',
          deltaData: { deletedIds: foundIds, isDeleted: true },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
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
          entityTypeId: 'fieldMapping',
          actionDesc: 'DELETE',
          sourceService: 'api-engine-svc',
          severity: 'ERROR',
          metadata: { ids: idArray, error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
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

      const finalWhere: any = {
        ...where,
        isDeleted: false,

        apiCategory: { isDeleted: false },
        dataDirection: { isDeleted: false },
        insurerRegistry: { isDeleted: false },

        OR: [
          { fieldId: null },
          {
            fieldId: { not: null },
            fieldDictionary: { isDeleted: false },
          },
        ],

        AND: [
          {
            OR: [
              { transformFns: null },
              { transformFns: { isDeleted: false } },
            ],
          },
        ],
      };

      const query: any = {
        where: finalWhere,
        orderBy,
        ...(take !== undefined && { take }),
        ...(skip !== undefined && { skip }),
      };

      if (dropdown) {
        if (select && Object.keys(select).length > 0) {
          query.select = select;
        }
      } else {
        query.include = {
          fieldDictionary: true,
          insurerRegistry: true,
          apiCategory: true,
          transformFns: true,
          dataDirection: true,
        };
      }

      const [items, total] = await Promise.all([
        this.repo.findAll<any>('fieldMapping', query),
        this.repo.count<any>('fieldMapping', finalWhere),
      ]);
    const mappedItems = dropdown
  ? items
  : await Promise.all(
      items.map(item => this.fieldMappingResponse(item))
    );

      return {
        items: mappedItems,
        total,
        page,
        totalPages: Math.ceil(total / limit),
        limit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_FIELD_MAPPING_ERROR",
          error: error.message,
          stack: error.stack,

        },
        "Error occurred while listing field mapping"
      );

      throw error;
    }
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
