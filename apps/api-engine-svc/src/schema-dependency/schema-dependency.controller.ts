import { Controller } from '@nestjs/common';
import { SchemaDependencyService } from './schema-dependency.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateSchemaDependencyDto, ListSchemaDependencyDto, UpdateSchemaDependencyDto } from './dto/schema-dependency.dto';

@Controller('schema-dependency')
export class SchemaDependencyController {
  constructor(private readonly schemaDependencyService: SchemaDependencyService) {}

   @GrpcMethod('ApiEngineService', 'CreateSchemaDependency')
     async createSchemaDependency(data: CreateSchemaDependencyDto & { meta?: any }) {
 
   const newschema= await this.schemaDependencyService.createSchemaDependency(data,
     );
       return newschema;
       
     }

       @GrpcMethod('ApiEngineService', 'GetSchemaDependency')
         async getSchemaDependency(payload: { id: string; meta?: any }) {
            const { id, meta } = payload;
           const mapping = await this.schemaDependencyService.getSchemaDependency(id,meta);
           return mapping;
         }
       
         @GrpcMethod('ApiEngineService', 'UpdateSchemaDependency')
         async updateSchemaDependency(data: { id: string;meta?:any } & UpdateSchemaDependencyDto) {
           const { id, ...dto } = data;
           const field = await this.schemaDependencyService.updateSchemaDependency(id, dto);
         return field;
         }
       
         @GrpcMethod('ApiEngineService', 'DeleteSchemaDependency')
         async deleteSchemaDependency(data: { ids: string[],meta?:any }) {
           await this.schemaDependencyService.deleteSchemaDependency(data.ids); return {};
         }
       
        @GrpcMethod('ApiEngineService', 'ListSchemaDependency')
     async listSchemaDependency(payload: ListSchemaDependencyDto): Promise<{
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
         dependsOnSchemaId,
         dependencyTypeId,
         deleted,
         createdBy,
         updatedBy,
         sortBy = 'createdAt',
         sortOrder = 'desc',
         searchTerm,
         dropdown = false,
         
       } = payload;
     
       const filters = { isActive, deleted, createdBy, updatedBy,schemaId,dependsOnSchemaId,dependencyTypeId};
     
       const result = await this.schemaDependencyService.listSchemaDependency({
         page,
         limit,
         filters,
         sortBy,
         sortOrder,
         searchTerm,
         dropdown,
       });
     
       const parsedItems = result.items
     
       return {
         items: parsedItems,
         total: result.total,
         currentPage: result.page,
         totalPages: result.totalPages,
       };
     }
     

}
