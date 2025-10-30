// import { Controller } from '@nestjs/common';
// import { GrpcMethod } from '@nestjs/microservices';
// import { InsurerRegistryService } from './insurer-registry.service';
// import { CreateInsurerRegistryDto, UpdateInsurerRegistryDto } from '../dtos/insurer-registry.dto';

// @Controller()
// export class InsurerRegistryController {
//   constructor(private readonly insurerRegistryService: InsurerRegistryService) {}

// //  @GrpcMethod('ApiEngineService', 'CreateInsurerRegistry')
// //   async createInsurerRegistry(data: CreateInsurerRegistryDto) {
// //     const registry = await this.insurerRegistryService.createInsurerRegistry(data);
// //     return { insurer_registry: registry }; 
// //   }

//  @GrpcMethod('ApiEngineService', 'GetInsurerRegistry')
//   async getInsurerRegistry(data: { id: string }) {
//     const registry = await this.insurerRegistryService.getInsurerRegistry(data.id);
//     return { insurer_registry: registry }; 
//   }

//  @GrpcMethod('ApiEngineService', 'UpdateInsurerRegistry')
//   async updateInsurerRegistry(data: { id: string } & UpdateInsurerRegistryDto) {
//     const updated = await this.insurerRegistryService.updateInsurerRegistry(data);
//     return { insurer_registry: updated }; 
//   }

//  @GrpcMethod('ApiEngineService', 'ListInsurerRegistries')
//   async listInsurerRegistry(data: {
//     page: number;
//     limit: number;
//     filters?: Record<string, string>;
//   }) {
//     const page = data.page || 1;
//     const page_size = data.limit || 10;
//     const filterMap = data.filters || {};

//     const servicePayload = {
//       page,
//       limit: page_size,
//       searchTerm: filterMap.searchTerm,
//       sortBy: filterMap.sortBy,
//       sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
//       active: filterMap.active ? filterMap.active === 'true' : undefined,
//       deleted: filterMap.deleted ? filterMap.deleted === 'true' : false,
//       environment: filterMap.environment ? Number(filterMap.environment) : undefined,
//       integrationStatus: filterMap.integrationStatus ? Number(filterMap.integrationStatus) : undefined,
//       gInsurerId: filterMap.gInsurerId,
//       createdBy: filterMap.createdBy,
//       updatedBy: filterMap.updatedBy,
//     };

//     const result = await this.insurerRegistryService.listInsurerRegistry(servicePayload);

//   return {
//     insurer_registries: result.insurer_registries, 
//     total_count: result.total_count,
//     page: result.page,      
//     page_size: result.page_size,
//   };
//   }

//  @GrpcMethod('ApiEngineService', 'DeleteInsurerRegistry')
//   async deleteInsurerRegistry(data: { id: string }) {
//     await this.insurerRegistryService.deleteInsurerRegistry(data.id);
//     return {
//       success: true,
//       deleted_count: 1,
//       failed_ids: [],
//     }; 
//   }
// }
