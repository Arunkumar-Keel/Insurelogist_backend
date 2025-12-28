import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma-service/prisma.service';
import { CreateSchemaDependencyDto, UpdateSchemaDependencyDto } from './dto/schema-dependency.dto';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class SchemaDependencyService {
  private readonly repo: RepositoryService;

  constructor(private readonly prisma: PrismaService,

  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createSchemaDependency(dto: CreateSchemaDependencyDto): Promise<any> {

    const [schema, dependency, dependencyType] = await Promise.all([
      this.repo.findFirst('schema', { id: dto.schemaId, isDeleted: false }),
      this.repo.findFirst('schema', { id: dto.dependsOnSchemaId, isDeleted: false }),
      this.repo.findFirst('apiEngineKeyValueStore', { id: dto.dependencyTypeId, isDeleted: false }),

    ]);

    if (!schema || !dependency) {
      return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
    }
    if (!dependencyType) {
      return ResponseFactory.notFound(ResponseMessages.SCHEMA.DEPENDENT_TYPE_FOUND);
    }
    const existingDependency = await this.repo.findFirst('schemaDependency', {
      schemaId: dto.schemaId,
      dependsOnSchemaId: dto.dependsOnSchemaId,
      dependencyTypeId: dto.dependencyTypeId,
      versionConstraint: dto.versionConstraint,

    });


    if (existingDependency) {
      return existingDependency;
    }
    const [schemaExists, dependsOnSchemaExists] = await Promise.all([
      this.repo.findFirst('schema', { id: dto.schemaId, isDeleted: false }),
      dto.dependsOnSchemaId
        ? this.repo.findFirst('schema', { id: dto.dependsOnSchemaId, isDeleted: false })
        : Promise.resolve(true),
    ]);

    if (!schemaExists) {
      throw new Error(`Schema with ID ${dto.schemaId} not found`);
    }

    if (dto.dependsOnSchemaId && !dependsOnSchemaExists) {
      throw new Error(`Dependent schema with ID ${dto.dependsOnSchemaId} not found`);
    }



    const newDependency = await this.repo.create('schemaDependency', {
      schemaId: dto.schemaId,
      dependsOnSchemaId: dto.dependsOnSchemaId ?? null,
      dependencyTypeId: dto.dependencyTypeId,
      isRequired: dto.isRequired ?? true,
      versionConstraint: dto.versionConstraint,
      isActive: dto.isActive ?? true,

    });

    return newDependency;
  }


  async getSchemaDependency(id: string) {
    const dependency = await this.repo.findFirst<any>(
      'schemaDependency',
      { id, isDeleted: false },
      undefined,
      { schema: true, dependsOnSchema: true, dependencyType: true }
    );

    if (!dependency) {
      return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
    }
    if (
      dependency.schema?.isDeleted ||
      dependency.dependsOnSchema?.isDeleted ||
      dependency.dependencyType?.isDeleted

    ) {
      return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);

    }
    return dependency;
  }



  async updateSchemaDependency(
    id: string,
    dto: Partial<UpdateSchemaDependencyDto>
  ): Promise<any> {
    const existing = await this.repo.findFirst<any>('schemaDependency', {
      id,
      isDeleted: false,
    });

    if (!existing) {
      return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
    }

    if (dto.schemaId) {
      const schema = await this.repo.findFirst('schema', {
        id: dto.schemaId,
        isDeleted: false,
      });
      if (!schema) {
        return ResponseFactory.notFound(
          ResponseMessages.SCHEMA.NOT_FOUND
        );
      }
    }
    if (dto.dependencyTypeId) {
      const dependencyType = await this.repo.findFirst('apiEngineKeyValueStore', {
        id: dto.dependencyTypeId,
        isDeleted: false,
      });

      if (!dependencyType) {
        return ResponseFactory.notFound(
          ResponseMessages.SCHEMA.DEPENDENT_TYPE_FOUND
        );
      }
    }

    if (dto.dependsOnSchemaId) {
      const dependsSchema = await this.repo.findFirst('schema', {
        id: dto.dependsOnSchemaId,
        isDeleted: false,
      });
      if (!dependsSchema) {
        return ResponseFactory.notFound(
          ResponseMessages.SCHEMA.DEPENDENT_FOUND
        );
      }
    }

    const updated = await this.repo.update<any, Partial<UpdateSchemaDependencyDto>>(
      'schemaDependency',
      { id },
      {
        schemaId: dto.schemaId ?? existing.schemaId,
        dependsOnSchemaId: dto.dependsOnSchemaId ?? existing.dependsOnSchemaId,
        dependencyTypeId: dto.dependencyTypeId ?? existing.dependencyType,
        versionConstraint: dto.versionConstraint ?? existing.versionConstraint,
        isRequired: dto.isRequired ?? existing.isRequired,
        isActive: dto.isActive ?? existing.isActive,
        updatedAt: new Date(),
      }
    );

    return updated;
  }


  async deleteSchemaDependency(ids: string[] | string) {
    const idArray = Array.isArray(ids)
      ? ids.filter(Boolean)
      : ids.split(',').map(id => id.trim()).filter(Boolean);

    const existing = await this.repo.findAll<any>('schemaDependency', {
      where: { id: { in: idArray }, isDeleted: false },
    });

    const foundIds = existing.map(field => field.id);
    const notFoundIds = idArray.filter(id => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
      return ResponseFactory.notFound(
        `Schema Dependency with IDs ${notFoundIds.join(', ')} not found or already deleted.`,
      );
    }

    await Promise.all(
      foundIds.map(id =>
        this.repo.update('schemaDependency', { id }, { isDeleted: true, deletedAt: new Date() }),
      ),
    );


  }

  async listSchemaDependency(pagination: {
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
      entityName: 'schemaDependency',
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
      schema: { isDeleted: false },
      dependsOnSchema: { isDeleted: false },
      dependencyType: { isDeleted: false },

    };
    const query: any = {
      where: finalWhere,
      orderBy,
    };


    if (dropdown && select && Object.keys(select).length > 0) {
      query.select = select;
    } else {
      query.include = {
        schema: true,
        dependsOnSchema: true,
        dependencyType: true,
      };
    }


    const disablePagination = !page || !limit || limit <= 0;

    if (!dropdown && !disablePagination) {
      query.take = take;
      query.skip = skip;
    }

    const [items, total] = await Promise.all([
      this.repo.findAll<any>('schemaDependency', query),
      this.repo.count<any>('schemaDependency', finalWhere),
    ]);

    return {
      items,
      total,
      page,
      totalPages: Math.ceil(total / (limit || 1)),
      limit,
    };
  }



}
