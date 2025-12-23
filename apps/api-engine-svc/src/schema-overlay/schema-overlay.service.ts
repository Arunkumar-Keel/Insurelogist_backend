import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { CreateSchemaOverlayDto, UpdateSchemaOverlayDto } from './dto/schema-overlay.dto';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { SchemaOverlay } from './interface/schemaoverlay.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class SchemaOverlayService {
  private readonly repo: RepositoryService;
  constructor(private readonly prisma: PrismaService) {
    this.repo = new RepositoryService(prisma);
  }
  async createSchemaOverlay(payload: { meta?: any } & CreateSchemaOverlayDto) {
    const { meta, ...dto } = payload;
    const baseSchema = await this.repo.findFirst('schema', {
      id: dto.baseSchemaId,
      isDeleted: false,
    });
    if (!baseSchema) {
      return ResponseFactory.notFound(ResponseMessages.SCHEMA_OVERLAY.BASE_SCHEMA_NOT_FOUND);
    }

    const insurerRegistry = await this.repo.findFirst('insurerRegistry', {
      id: dto.iRegistryId,
      isDeleted: false,
    });
    if (!insurerRegistry) {
      return ResponseFactory.notFound(ResponseMessages.SCHEMA_OVERLAY.REGISTRY_NOT_FOUND);
    }
    const overlayType = await this.repo.findFirst('apiEngineKeyValueStore', {
      id: dto.overlayTypeId,
      isDeleted: false,
    });
    if (!overlayType) {
      return ResponseFactory.notFound(ResponseMessages.SCHEMA_OVERLAY.OVERLAY_NOT_FOUND);
    }

    const existing = await this.repo.findFirst('schemaOverlay', {
      baseSchemaId: dto.baseSchemaId,
      iRegistryId: dto.iRegistryId,
      apiVersion: dto.apiVersion,
      isDeleted: false,
    });
    if (existing) {
      return ResponseFactory.conflict(ResponseMessages.SCHEMA_OVERLAY.ALREADY_EXISTS);
    }

    const overlay = await this.repo.create<SchemaOverlay, Partial<SchemaOverlay>>(
      'schemaOverlay',
      {
        ...dto,
        isActive: dto.isActive ?? true,
      },
    );
    return overlay;
  }
  async getSchemaOverlay(id: string): Promise<any> {
    const overlay = await this.repo.findFirst(
      'schemaOverlay',
      { id, isDeleted: false },
      undefined,
      { baseSchema: true, insurerRegistry: true, overlayType: true }
    );
    if (!overlay) {
      return ResponseFactory.notFound(ResponseMessages.SCHEMA_OVERLAY.NOT_FOUND);
    } return overlay;
  }

  async updateSchemaOverlay(id: string, dto: Partial<UpdateSchemaOverlayDto>) {
    const overlay = await this.repo.findFirst<SchemaOverlay>(
      'schemaOverlay',
      { id, isDeleted: false } as Partial<SchemaOverlay>
    );
    if (!overlay) {
      return ResponseFactory.notFound(ResponseMessages.SCHEMA_OVERLAY.NOT_FOUND);
    }

    if (dto.baseSchemaId && dto.baseSchemaId !== overlay.baseSchemaId) {
      const baseSchema = await this.repo.findFirst('schema', {
        id: dto.baseSchemaId,
        isDeleted: false,
      });
      if (!baseSchema) {
        return ResponseFactory.notFound(ResponseMessages.SCHEMA_OVERLAY.BASE_SCHEMA_NOT_FOUND);
      }
    }
    if (dto.overlayTypeId && dto.overlayTypeId !== overlay.overlayTypeId) {
      const overlay = await this.repo.findFirst('apiEngineKeyValueStore', {
        id: dto.overlayTypeId,
        isDeleted: false,
      });
      if (!overlay) {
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
        return ResponseFactory.conflict(ResponseMessages.SCHEMA_OVERLAY.ALREADY_EXISTS);
      }
    }

    // Update the overlay
    const updatedOverlay = await this.repo.update('schemaOverlay', { id }, dto);

    return updatedOverlay;
  }

  async deleteSchema(ids: string[] | string) {
    const idArray = Array.isArray(ids)
      ? ids.filter(Boolean)
      : ids.split(',').map(id => id.trim()).filter(Boolean);

    const existing = await this.repo.findAll<any>('schemaOverlay', {
      where: { id: { in: idArray }, isDeleted: false },
    });

    const foundIds = existing.map(field => field.id);
    const notFoundIds = idArray.filter(id => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
      return ResponseFactory.notFound(
        `schemaOverlay with IDs ${notFoundIds.join(', ')} not found or already deleted.`,
      );
    }

    await Promise.all(
      foundIds.map(id =>
        this.repo.update('schemaOverlay', { id }, { isDeleted: true, updatedAt: new Date() }),
      ),
    );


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
    const {
      page = 1,
      limit = 10,
      filters = {},
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
    } = pagination;

    const { where, orderBy, take, skip } = buildQueryOptions({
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

    const query: any = { where, orderBy };

    // Include only baseSchema and insurerRegistry
    query.include = {
      baseSchema: { select: { id: true, name: true } },
      overlayType: { select: { id: true, keyName: true } },
      insurerRegistry: { select: { id: true, gInsurerId: true } },
    };

    if (!dropdown) {
      if (take) query.take = take;
      if (skip) query.skip = skip;
    }

    const [items, total] = await Promise.all([
      this.repo.findAll<any>('schemaOverlay', query),
      this.repo.count<any>('schemaOverlay', where),
    ]);



    return {
      items: items.map((i) => ({
        id: i.id,
        name: i.name,
        overlayType: i.overlayType,
        apiVersion: i.apiVersion,
        isActive: i.isActive,
        effectiveFrom: i.effectiveFrom,
        effectiveTo: i.effectiveTo,
        overlaySchema: i.overlaySchema,
        baseSchema: i.baseSchema ? { id: i.baseSchema.id, name: i.baseSchema.name } : null,
        insurerRegistry: i.insurerRegistry
          ? { id: i.insurerRegistry.id, gInsurerId: i.insurerRegistry.gInsurerId }
          : null,
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
      limit,
    };
  }



}
