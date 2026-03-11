import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { CreateSchemaOverlayDto, UpdateSchemaOverlayDto } from './dto/schema-overlay.dto';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { SchemaOverlay } from './interface/schemaoverlay.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';

@Injectable()
export class SchemaOverlayService {
  constructor(
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,
    @Inject('LOGGER') private readonly logger: Logger,

  ) { }
  private SchemaOverlayResponse(item) {
    return {
      id: item?.id,
      baseSchemaId: item?.baseSchemaId,
      iRegistryId: item?.iRegistryId,
      overlayName: item?.overlayName,
      overlaySchema: item?.overlaySchema,
      apiVersion: item?.apiVersion,
      description: item?.description,
      isActive: item?.isActive,
      createdBy: item?.createdBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      overlayTypeId: item?.overlayTypeId,
      baseSchema: item?.baseSchema ? {
        id: item?.baseSchema?.id,
        name: item?.baseSchema?.name,
      } : null,
      insurerRegistry: item?.insurerRegistry ? {
        id: item?.insurerRegistry?.id,
        gInsurerId: item?.insurerRegistry?.gInsurerId
      } : null,
      overlayType: item?.overlayType ? {
        id: item?.overlayType?.id,
        keyName: item?.overlayType?.keyName,
      } : null,
      priority: item?.priority,
    }
  }

  async createSchemaOverlay(payload: { meta?: any } & CreateSchemaOverlayDto) {
    const { meta, ...dto } = payload;
    try {
      const baseSchema = await this.repo.findFirst('schema', {
        id: dto.baseSchemaId,
        isDeleted: false,
      });
      if (!baseSchema) {
        this.logger.warn({
          action: 'BASE_SCHEMA_NOT_FOUND',
          baseSchemaId: dto.baseSchemaId,
          requestId: meta?.requestId,
        });
        return ResponseFactory.notFound(ResponseMessages.SCHEMA_OVERLAY.BASE_SCHEMA_NOT_FOUND);
      }

      const insurerRegistry = await this.repo.findFirst('insurerRegistry', {
        id: dto.iRegistryId,
        isDeleted: false,
      });
      if (!insurerRegistry) {
        this.logger.warn({
          action: 'INSURER_REGISTRY_NOT_FOUND',
          iRegistryId: dto.iRegistryId,
          requestId: meta?.requestId,
        });
        return ResponseFactory.notFound(ResponseMessages.SCHEMA_OVERLAY.REGISTRY_NOT_FOUND);
      }
      const overlayType = await this.repo.findFirst('apiEngineKeyValueStore', {
        id: dto.overlayTypeId,
        isDeleted: false,
      });
      if (!overlayType) {
        this.logger.warn({
          action: 'OVERLAY_TYPE_NOT_FOUND',
          overlayTypeId: dto.overlayTypeId,
          requestId: meta?.requestId,
        });
        return ResponseFactory.notFound(ResponseMessages.SCHEMA_OVERLAY.OVERLAY_NOT_FOUND);
      }

      const existing = await this.repo.findFirst('schemaOverlay', {
        baseSchemaId: dto.baseSchemaId,
        iRegistryId: dto.iRegistryId,
        apiVersion: dto.apiVersion,
        isDeleted: false,
      });
      if (existing) {
        this.logger.warn({
          action: 'SCHEMA_OVERLAY_ALREADY_EXISTS',
          baseSchemaId: dto.baseSchemaId,
          iRegistryId: dto.iRegistryId,
          apiVersion: dto.apiVersion,
          requestId: meta?.requestId,
        });
        return ResponseFactory.conflict(ResponseMessages.SCHEMA_OVERLAY.ALREADY_EXISTS);
      }

      const overlay = await this.repo.create<SchemaOverlay, Partial<SchemaOverlay>>(
        'schemaOverlay',
        {
          ...dto,
          isActive: dto.isActive ?? true,
        },
      ) as any;
      this.logger.info({
        action: 'CREATE_SCHEMA_OVERLAY_SUCCESS',
        schemaOverlayId: overlay.id,
      });
      await this.auditHelper.log({
        entityTypeId: 'schemaOverlay',
        entityId: overlay.id,
        actionDesc: 'CREATE',
        sourceService: 'api-engine-svc',
        severity: 'INFO',
        deltaData: overlay,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => console.error('Audit log failed', err));

      return this.SchemaOverlayResponse(overlay);
    } catch (error) {
      this.logger.error({ action: 'CREATE_API_ENDPOINT_ERROR', error: error.message, stack: error.stack });

      await this.auditHelper.log({
        entityTypeId: 'schemaOverlay',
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

  async getSchemaOverlay(id: string, meta?: any): Promise<any> {
    try {
      const overlay = await this.repo.findActiveById<any>(
        'schemaOverlay',
        id,
        undefined,
        {
          baseSchema: true,
          insurerRegistry: true, overlayType: true
        }
      );
      if (!overlay) {
        this.logger.warn({
          action: 'SCHEMA_OVERLAY_NOT_FOUND',
          schemaOverlayId: id,
          requestId: meta?.requestId,
        });

        return ResponseFactory.notFound(
          ResponseMessages.SCHEMA_OVERLAY.NOT_FOUND,
        );
      }

      if (
        overlay.baseSchema?.isDeleted ||
        overlay.insurerRegistry?.isDeleted ||
        overlay.overlayType?.isDeleted

      ) {
        this.logger.warn({
          action: 'SCHEMA_OVERLAY_REFERENCE_DELETED',
          schemaOverlayId: id,
        });
        return ResponseFactory.notFound(ResponseMessages.SCHEMA_OVERLAY.NOT_FOUND);

      }

      this.logger.info({
        action: 'GET_SCHEMA_OVERLAY_SUCCESS',
        schemaOverlayId: id
      });
      if (meta?.authorization) {

        await this.auditHelper.log({
          entityTypeId: 'schemaOverlay',
          entityId: overlay?.id,
          actionDesc: 'VIEW',
          sourceService: 'api-engine-svc',
          severity: 'INFO',
          fullBeforeData: null,
          deltaData: overlay,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => console.error('Audit log failed', err));
      }
      return this.SchemaOverlayResponse(overlay);
    } catch (error) {
      this.logger.error(
        {
          action: 'GET_SCHEMA_OVERLAY_ERROR',
          schemaOverlayId: id,
          message: error.message,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
        },
        error.stack,
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'schemaOverlay',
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

    async getschemaOverlaytransform(baseSchemaId: string,iRegistryId:string, meta?: any): Promise<any> {
    try {
      const overlay = await this.repo.findFirst<any>(
        'schemaOverlay',
        {
        baseSchemaId,
        iRegistryId,
        },
        undefined,
        {
          baseSchema: true,
          insurerRegistry: true, overlayType: true
        }
      );
      if (!overlay) {
        // this.logger.warn({
        //   action: 'SCHEMA_OVERLAY_NOT_FOUND',
        //   schemaOverlayId: id,
        //   requestId: meta?.requestId,
        // });

        return ResponseFactory.notFound(
          ResponseMessages.SCHEMA_OVERLAY.NOT_FOUND,
        );
      }

      if (
        overlay.baseSchema?.isDeleted ||
        overlay.insurerRegistry?.isDeleted ||
        overlay.overlayType?.isDeleted

      ) {
        // this.logger.warn({
        //   action: 'SCHEMA_OVERLAY_REFERENCE_DELETED',
        //   schemaOverlayId: id,
        // });
        return ResponseFactory.notFound(ResponseMessages.SCHEMA_OVERLAY.NOT_FOUND);

      }

      // this.logger.info({
      //   action: 'GET_SCHEMA_OVERLAY_SUCCESS',
      //   schemaOverlayId: id
      // });
      if (meta?.authorization) {

        await this.auditHelper.log({
          entityTypeId: 'schemaOverlay',
          entityId: overlay?.id,
          actionDesc: 'VIEW',
          sourceService: 'api-engine-svc',
          severity: 'INFO',
          fullBeforeData: null,
          deltaData: overlay,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => console.error('Audit log failed', err));
      }
      return this.SchemaOverlayResponse(overlay);
    } catch (error) {
      // this.logger.error(
      //   {
      //     action: 'GET_SCHEMA_OVERLAY_ERROR',
      //     schemaOverlayId: id,
      //     message: error.message,
      //     requestId: meta?.requestId,
      //     correlationId: meta?.correlationId,
      //   },
      //   error.stack,
      // );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'schemaOverlay',
          // entityId: id,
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
  async updateSchemaOverlay(id: string, dto: Partial<UpdateSchemaOverlayDto>, meta?: any) {
    try {
      const overlay = await this.repo.findFirst<SchemaOverlay>(
        'schemaOverlay',
        { id, isDeleted: false } as Partial<SchemaOverlay>
      );
      if (!overlay) {
        this.logger.warn({
          action: 'SCHEMA_OVERLAY_NOT_FOUND',
          schemaOverlayId: id,
        });
        return ResponseFactory.notFound(ResponseMessages.SCHEMA_OVERLAY.NOT_FOUND);
      }

      if (dto.baseSchemaId && dto.baseSchemaId !== overlay.baseSchemaId) {
        const baseSchema = await this.repo.findFirst('schema', {
          id: dto.baseSchemaId,
          isDeleted: false,
        });
        if (!baseSchema) {
          this.logger.warn({
            action: 'BASE_SCHEMA_NOT_FOUND',
            baseSchemaId: dto.baseSchemaId,
          });
          return ResponseFactory.notFound(ResponseMessages.SCHEMA_OVERLAY.BASE_SCHEMA_NOT_FOUND);
        }
      }
      if (dto.overlayTypeId && dto.overlayTypeId !== overlay.overlayTypeId) {
        const overlay = await this.repo.findFirst('apiEngineKeyValueStore', {
          id: dto.overlayTypeId,
          isDeleted: false,
        });
        if (!overlay) {
          this.logger.warn({
            action: 'OVERLAY_TYPE_NOT_FOUND',
            overlayTypeId: dto.overlayTypeId,
          });
          return ResponseFactory.notFound(ResponseMessages.SCHEMA_OVERLAY.OVERLAY_NOT_FOUND);
        }
      }
      // If iRegistryId is updated, validate it
      if (dto.iRegistryId && dto.iRegistryId !== overlay.iRegistryId) {
        const insurerRegistry = await this.repo.findFirst('insurerRegistry', {
          id: dto.iRegistryId,
          isDeleted: false,
        });
        if (!insurerRegistry) {
          this.logger.warn({
            action: 'INSURER_REGISTRY_NOT_FOUND',
            registryId: dto.iRegistryId,
          });
          return ResponseFactory.notFound(ResponseMessages.SCHEMA_OVERLAY.REGISTRY_NOT_FOUND);
        }
      }

      // If apiVersion is updated, check for duplicates
      if (dto.apiVersion && dto.apiVersion !== overlay.apiVersion) {
        const existing = await this.repo.findFirst('schemaOverlay', {
          baseSchemaId: dto.baseSchemaId || overlay.baseSchemaId,
          iRegistryId: dto.iRegistryId || overlay.iRegistryId,
          apiVersion: dto.apiVersion,
          isDeleted: false,
        });
        if (existing) {
          this.logger.warn({
            action: 'SCHEMA_OVERLAY_DUPLICATE',
            schemaOverlayId: id,
            apiVersion: dto.apiVersion,
          });
          return ResponseFactory.conflict(ResponseMessages.SCHEMA_OVERLAY.ALREADY_EXISTS);
        }
      }

      // Update the overlay
      const updatedOverlay = await this.repo.update('schemaOverlay', { id }, dto);
      this.logger.info({
        action: 'UPDATE_SCHEMA_OVERLAY_SUCCESS',
        schemaOverlayId: id,

      });
      await this.auditHelper.log({
        entityTypeId: 'schemaOverlay',
        entityId: id,
        actionDesc: 'UPDATE',
        sourceService: 'api-engine-svc',
        severity: 'INFO',
        fullBeforeData: overlay,
        fullAfterData: updatedOverlay,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error('Audit log failed', err));

      return this.SchemaOverlayResponse(updatedOverlay);
    } catch (error) {
      this.logger.error(
        { action: 'UPDATE_SCHEMA_OVERLAY_ERROR', error: error.message, stack: error.stack },
        'Error while updating Schema Overlay'
      );

      await this.auditHelper.log({
        entityTypeId: 'schemaOverlay',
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

  async deleteSchema(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids.split(',').map(id => id.trim()).filter(Boolean);

      const existing = await this.repo.findAll<any>('schemaOverlay', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map(field => field.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: 'DELETE_SCHEMA_OVERLAY_NOT_FOUND', notFoundIds },
          'Some Schema Overlay IDs not found or already deleted'
        );
        return ResponseFactory.notFound(
          `schemaOverlay with IDs ${notFoundIds.join(', ')} not found or already deleted.`,
        );
      }

      await Promise.all(
        foundIds.map(id =>
          this.repo.update('schemaOverlay', { id }, { isDeleted: true, updatedAt: new Date() }),
        ),
      );
      await this.auditHelper.log({
        entityTypeId: 'schemaOverlay',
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


    } catch (error) {
      this.logger.error(
        { action: 'DELETE_SCHEMAOVERLAY_ERROR', ids, error: error.message, stack: error.stack },
        'Error occurred while deleting Schema Overlay'
      );

      await this.auditHelper.log({
        entityTypeId: 'schemaOverlay',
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

  async listSchema(pagination: {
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
        entityName: 'schemaOverlay',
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
        insurerRegistry: { isDeleted: false },
        overlayType: { isDeleted: false },
        baseSchema: { isDeleted: false },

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
          insurerRegistry: true,
          overlayType: true,
          baseSchema: true,
        };
      }
      const disablePagination = !page || !limit || limit <= 0;
      if (!dropdown && !disablePagination) {
        query.take = take;
        query.skip = skip;
      }


      const [items, total] = await Promise.all([
        this.repo.findAll<any>('schemaOverlay', query),
        this.repo.count<any>('schemaOverlay', finalWhere),
      ]);



      return {
        items:  (items || []).map(item => this.SchemaOverlayResponse(item)),
        total,
        page,
        totalPages: Math.ceil(total / limit),
        limit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_SCHEMA_OVERLAY_ERROR",
          error: error.message,
          stack: error.stack,

        },
        "Error occurred while listing schema overlay"
      );

      throw error;
    }
  }



}
