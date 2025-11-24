import { Controller} from '@nestjs/common';
import { SchemaBindingService } from './schema-binding.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateSchemaBindingDto, ListSchemaBindingDto, UpdateSchemaBindingDto } from './dto/schema-binding.dto';

@Controller('schema-binding')
export class SchemaBindingController {
  constructor(private readonly schemaBindingService: SchemaBindingService) {}

  @GrpcMethod('ApiEngineService', 'CreateSchemaBinding')
    async createSchemaBinding(data: CreateSchemaBindingDto & { meta?: any }) {
      const newField = await this.schemaBindingService.createSchemaBinding(data);
      return newField;
  
    }
  
    @GrpcMethod('ApiEngineService', 'GetSchemaBinding')
    async getSchemaBinding(payload: { id: string; meta?: any }) {
      const { id, meta } = payload;
      const mapping = await this.schemaBindingService.getSchemaBinding(id,meta);
      return mapping
      };
    
  
    @GrpcMethod('ApiEngineService', 'UpdateSchemaBinding')
    async updateSchemaBinding(data: { id: string ,meta?: any} & UpdateSchemaBindingDto) {
      const { id,meta, ...dto } = data;
      const field = await this.schemaBindingService.updateSchemaBinding(id, dto,meta);
      return field;
    
    }
  
    @GrpcMethod('ApiEngineService', 'DeleteSchemaBinding')
    async deleteSchemaBinding(data: { ids: string[],meta?:any }) {
      await this.schemaBindingService.deleteSchemaBinding(data.ids,data.meta); return {};
    }
  
    @GrpcMethod('ApiEngineService', 'ListSchemaBinding')
    async listSchemaBinding(payload: ListSchemaBindingDto): Promise<{
      items: any[];
      total: number;
      currentPage: number;
      totalPages: number;
    }> {
      const {
        page,
        limit,
        isActive,
        schemaId,
        apiEngineKeyValueStoreId,
        bindingTargetId,
        environmentId,
        bindingTargetTypeId,
        bindingContextId,
        createdBy,
        updatedBy,
        sortBy = 'createdAt',
        sortOrder = 'desc',
        searchTerm,
        dropdown = false,
  
      } = payload;
  
      const filters = { isActive, createdBy, updatedBy, schemaId,apiEngineKeyValueStoreId,bindingTargetId,environmentId,bindingTargetTypeId,bindingContextId};
  
      const result = await this.schemaBindingService.listSchemaBinding({
        page,
        limit,
        filters,
        sortBy,
        sortOrder,
        searchTerm,
        dropdown,
      });
  
     
  
      return {
        items:result.items,
        total: result.total,
        currentPage: result.page,
        totalPages: result.totalPages,
      };
    }
  
 
}
