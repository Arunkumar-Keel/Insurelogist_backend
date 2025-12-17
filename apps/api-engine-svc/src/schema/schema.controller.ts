import { Controller } from '@nestjs/common';
import { SchemaService } from './schema.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateSchemaDto, ListSchemaDto, UpdateSchemaDto } from './dto/schema.dto';

@Controller('schema')
export class SchemaController {
  constructor(private readonly schemaService: SchemaService) { }

  @GrpcMethod('ApiEngineService', 'CreateSchema')
  async createSchema(data: any) {
     const parsedData = {
       ...data,
       jsonSchema: data.jsonSchema ? JSON.parse(data.jsonSchema) : {},

 
     };
    const newField = await this.schemaService.createSchema(parsedData);
   return {
    ...newField,
    jsonSchema: JSON.stringify(newField.jsonSchema),

  };

  }

  @GrpcMethod('ApiEngineService', 'GetSchema')
  async getSchema({ id }: { id: string }) {    
    const mapping = await this.schemaService.getSchema(id) as any;
    
    return {
      ...mapping,
      jsonSchema: JSON.stringify(mapping.jsonSchema),
    };
  }

   @GrpcMethod('ApiEngineService', 'GetSchemaResponse')
  async getSchemaResponse({ apiCategoryId,schemaTypeId }: { apiCategoryId: string ,schemaTypeId:string}) {
    const mapping = await this.schemaService.getSchemaResponse( apiCategoryId,schemaTypeId) ;
    return {
      ...mapping,
      jsonSchema: JSON.stringify(mapping.jsonSchema),
    };
  }

  @GrpcMethod('ApiEngineService', 'UpdateSchema')
  async updateSchema(data: { id: string } & UpdateSchemaDto) {
    const { id, ...dto } = data;
    const parsedDto = {
     ...dto,
     jsonSchema: typeof dto.jsonSchema === 'string' ? JSON.parse(dto.jsonSchema) : dto.jsonSchema ,

   };
    const field = await this.schemaService.updateSchema(id, parsedDto);
    return {
      ...field,
      jsonSchema: typeof field.jsonSchema === 'object' ? JSON.stringify(field.jsonSchema) : field.headersConfig,
    };
  }

  @GrpcMethod('ApiEngineService', 'DeleteSchema')
  async deleteSchema(data: { ids: string[] }) {
    await this.schemaService.deleteSchema(data.ids); return {};
  }

  @GrpcMethod('ApiEngineService', 'ListSchema')
async listSchema(payload: ListSchemaDto) {
  const {
    page,
    limit,
    isActive,
    apiCategoryId,
    schemaTypeId,
    compatibilityModeId,
    createdBy,
    updatedBy,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    searchTerm,
    dropdown = false,
  } = payload;

  const filters: Record<string, any> = {};

  if (isActive !== undefined) filters.isActive = isActive;
  if (apiCategoryId) filters.apiCategoryId = apiCategoryId;
  if (schemaTypeId) filters.schemaTypeId = schemaTypeId;
  if (compatibilityModeId) filters.compatibilityModeId = compatibilityModeId;
  if (createdBy) filters.createdBy = createdBy;
  if (updatedBy) filters.updatedBy = updatedBy;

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
