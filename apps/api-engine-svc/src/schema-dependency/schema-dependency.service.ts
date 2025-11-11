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
       
    
    
    const existingDependency = await this.repo.findFirst('schemaDependency', {
        schemaId: dto.schemaId,
        dependsOnSchemaId: dto.dependsOnSchemaId,
        dependencyType: dto.dependencyType ,
        versionConstraint: dto.versionConstraint,
        
      });
    
     
  if (existingDependency) {
    return existingDependency; // or throw an error if needed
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

    
     
        const newDependency  = await this.repo.create('schemaDependency', {
          schemaId: dto.schemaId,
          dependsOnSchemaId: dto.dependsOnSchemaId ?? null,
          dependencyType:dto.dependencyType,
          isRequired: dto.isRequired ?? true,
          isActive: dto.isActive ?? true,
    
        });
    
        return newDependency ;
      }


   async getSchemaDependency(id: string) {
  const dependency = await this.repo.findFirst(
    'schemaDependency',
    { id, isDeleted: false }, 
    undefined,                 
    { schema: true, dependsOnSchema: true } 
  );

  if (!dependency) {
    return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
  }
  return dependency;
}


      
       async updateSchemaDependency(id: string, dto: Partial<UpdateSchemaDependencyDto>): Promise<any> {
        const existing = await this.repo.findFirst<any>('schemaDependency', { id, isDeleted: false });
        if (!existing) {
          return ResponseFactory.notFound(ResponseMessages.SCHEMA.NOT_FOUND);
        }
       
        
      
        const updated = await this.repo.update<any, Partial<UpdateSchemaDependencyDto>>(
          'schema',
          { id },
          {
            schemaId: dto.schemaId ?? existing.schemaId,
            dependsOnSchemaId: dto.dependsOnSchemaId ?? existing.dependsOnSchemaId,
            dependencyType: dto.dependencyType ?? existing.dependencyType,
            versionConstraint: dto.versionConstraint ?? existing.versionConstraint,
            isRequired: dto.isRequired ?? existing.isRequired,
            isActive: dto.isActive ?? existing.isActive,
          },
        );
      
        return updated;
      }
      
      async deleteSchemaDependency(ids: string[] | string) {
        const idArray = Array.isArray(ids)
          ? ids.filter(Boolean)
          : ids.split(',').map(id => id.trim()).filter(Boolean);
      
        const existing = await this.repo.findAll<any>('schema', {
          where: { id: { in: idArray }, isDeleted: false },
        });
      
        const foundIds = existing.map(field => field.id);
        const notFoundIds = idArray.filter(id => !foundIds.includes(id));
      
        if (notFoundIds.length > 0) {
          return ResponseFactory.notFound(
            `Schema with IDs ${notFoundIds.join(', ')} not found or already deleted.`,
          );
        }
      
        await Promise.all(
          foundIds.map(id =>
            this.repo.update('schema', { id }, { isDeleted: true, updatedAt: new Date() }),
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
          entityName: 'schema',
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
            name: true,
            apiCategoryId: true,
            apiCategory: {
              select: { id: true, keyName: true }, 
            },
          };
        } else if (select && Object.keys(select).length > 0) {
          query.select = select;
        } else {
          query.include = {
            apiCategory: true,
          };
        }
      
        if (!dropdown) {
          if (take) query.take = take;
          if (skip) query.skip = skip;
        }
      
        const [items, total] = await Promise.all([
          this.repo.findAll<any>('schema', query),
          this.repo.count<any>('schema', where),
        ]);
      
        const parsedItems = items.map((item) => ({
          ...item,
          jsonSchema:
            typeof item.jsonSchema === 'string'
              ? (() => {
                  try {
                    return JSON.parse(item.jsonSchema);
                  } catch {
                    return item.jsonSchema;
                  }
                })()
              : item.jsonSchema,
        }));
      
        if (dropdown) {
          return {
            items: parsedItems.map((i) => ({
              id: i.id,
              name: i.name,
              apiCategoryId: i.apiCategoryId,
              apiCategory: i.apiCategory
                ? { id: i.apiCategory.id, keyName: i.apiCategory.keyName }
                : null,
            })),
            total,
            page,
            totalPages: Math.ceil(total / limit),
            limit,
          };
        }
      
        return {
          items: parsedItems,
          total,
          page,
          totalPages: Math.ceil(total / limit),
          limit,
        };
      }
      

}
