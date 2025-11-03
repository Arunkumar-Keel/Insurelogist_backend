import { Controller } from '@nestjs/common';
import { SchemaService } from './schema.service';
import { GrpcMethod } from '@nestjs/microservices';
import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ListSchemaDto, UpdateSchemaDto } from './dto/schema.dto';

@Controller('schema')
export class SchemaController {
  constructor(private readonly schemaService: SchemaService) {}

   @GrpcMethod('ApiEngineService', 'CreateSchema')
    async createSchema(data: any) {
      let parsedJsonSchema: Record<string, any> = {};

  if (typeof data.jsonSchema === 'string') {
    try {
      parsedJsonSchema = JSON.parse(data.jsonSchema);
    } catch {
      parsedJsonSchema = {};
    }
  } else {
    parsedJsonSchema = data.jsonSchema ?? {};
  }

  const newField = await this.schemaService.createSchema({
    ...data,
    jsonSchema: parsedJsonSchema, 
  });
      return {
        ...newField,
        jsonSchema: JSON.stringify(newField.jsonSchema ?? {}),
      };
    }
  
    @GrpcMethod('ApiEngineService', 'GetSchema')
    async getSchema({ id }: { id: string }) {
      const mapping = await this.schemaService.getSchema(id) as any;
      return {
        ...mapping,
        jsonSchema: JSON.stringify(mapping.jsonSchema || {}),
      };
    }
  
    @GrpcMethod('ApiEngineService', 'UpdateSchema')
    async updateSchema(data: { id: string } & UpdateSchemaDto) {
      const { id, ...dto } = data;
      const field = await this.schemaService.updateSchema(id, dto);
     return {
        ...field,
        jsonSchema: JSON.stringify(field.jsonSchema || {}),
      };
    }
  
    @GrpcMethod('ApiEngineService', 'DeleteSchema')
    async deleteSchema(data: { ids: string[] }) {
      await this.schemaService.deleteSchema(data.ids); return {};
    }
  
   @GrpcMethod('ApiEngineService', 'ListSchema')
async listSchema(payload: ListSchemaDto): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
}> {
  const {
    page,
    limit,
    isActive,
    apiCategoryId,
    deleted,
    createdBy,
    updatedBy,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    searchTerm,
    dropdown = false,
    
  } = payload;

  const filters = { isActive, deleted, createdBy, updatedBy,apiCategoryId };

  const result = await this.schemaService.listSchema({
    page,
    limit,
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  });

  const parsedItems = result.items.map((item) => ({
    ...item,
    jsonSchema:
      typeof item.jsonSchema === 'object'
        ? JSON.stringify(item.jsonSchema)
        : item.jsonSchema,
  }));

  return {
    items: parsedItems,
    total: result.total,
    currentPage: result.page,
    totalPages: result.totalPages,
  };
}

}
