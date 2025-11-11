import { Controller} from '@nestjs/common';
import { SchemaBindingService } from './schema-binding.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateSchemaBindingDto } from './dto/schema-binding.dto';

@Controller('schema-binding')
export class SchemaBindingController {
  constructor(private readonly schemaBindingService: SchemaBindingService) {}

  @GrpcMethod('ApiEngineService', 'CreateSchemaBinding')
    async createSchemaBinding(data: CreateSchemaBindingDto) {
      const newField = await this.schemaBindingService.createSchemaBinding(data);
      return newField;
  
    }
  
    // @GrpcMethod('ApiEngineService', 'GetSchemaBinding')
    // async getSchemaBinding({ id }: { id: string }) {
    //   const mapping = await this.schemaBindingService.getSchemaBinding(id) as any;
    //   return {
    //     ...mapping,
    //     jsonSchema: JSON.stringify(mapping.jsonSchema || {}),
    //   };
    // }
  
    // @GrpcMethod('ApiEngineService', 'UpdateSchemaBinding')
    // async updateSchemaBinding(data: { id: string } & UpdateSchemaDto) {
    //   const { id, ...dto } = data;
    //   const field = await this.schemaBindingService.updateSchemaBinding(id, dto);
    //   return {
    //     ...field,
    //     jsonSchema: JSON.stringify(field.jsonSchema || {}),
    //   };
    // }
  
    // @GrpcMethod('ApiEngineService', 'DeleteSchemaBinding')
    // async deleteSchemaBinding(data: { ids: string[] }) {
    //   await this.schemaBindingService.deleteSchemaBinding(data.ids); return {};
    // }
  
    // @GrpcMethod('ApiEngineService', 'ListSchemaBinding')
    // async listSchemaBinding(payload: ListSchemaDto): Promise<{
    //   items: any[];
    //   total: number;
    //   currentPage: number;
    //   totalPages: number;
    // }> {
    //   const {
    //     page,
    //     limit,
    //     isActive,
    //     apiCategoryId,
    //     deleted,
    //     createdBy,
    //     updatedBy,
    //     sortBy = 'createdAt',
    //     sortOrder = 'desc',
    //     searchTerm,
    //     dropdown = false,
  
    //   } = payload;
  
    //   const filters = { isActive, deleted, createdBy, updatedBy, apiCategoryId };
  
    //   const result = await this.schemaBindingService.listSchemaBinding({
    //     page,
    //     limit,
    //     filters,
    //     sortBy,
    //     sortOrder,
    //     searchTerm,
    //     dropdown,
    //   });
  
    //   const parsedItems = result.items.map((item) => ({
    //     ...item,
    //     jsonSchema:
    //       typeof item.jsonSchema === 'object'
    //         ? JSON.stringify(item.jsonSchema)
    //         : item.jsonSchema,
    //   }));
  
    //   return {
    //     items: parsedItems,
    //     total: result.total,
    //     currentPage: result.page,
    //     totalPages: result.totalPages,
    //   };
    // }
  
 
}
