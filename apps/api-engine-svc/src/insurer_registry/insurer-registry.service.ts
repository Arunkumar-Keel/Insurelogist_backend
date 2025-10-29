// import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
// import { RpcException } from '@nestjs/microservices';
// import { CreateInsurerRegistryDto, UpdateInsurerRegistryDto } from '../dtos/insurer-registry.dto';
// import * as grpc from '@grpc/grpc-js';
// import { Prisma, IntegrationStatus, Environment } from '@prisma/client-api-engine';
// import { PrismaService } from '../prisma-service/prisma.service';
// import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';

// function toGrpcTimestamp(date: Date | null) {
//   return date ? { seconds: Math.floor(date.getTime() / 1000), nanos: 0 } : null;
// }
// @Injectable()
// export class InsurerRegistryService {
//   constructor(private readonly prisma: PrismaService,
//     private readonly grpcValidator: DynamicGrpcValidationService) { }

//       private envMap = {
//     1: Environment.dev,
//     2: Environment.uat,
//     3: Environment.prod,
//   };

//   private statusMap = {
//     1: IntegrationStatus.in_progress,
//     2: IntegrationStatus.pending,
//     3: IntegrationStatus.configured,
//     4: IntegrationStatus.failed,
//     5: IntegrationStatus.error,
//   };

//   // async createInsurerRegistry(dto: CreateInsurerRegistryDto) {
//   //    const environment = this.envMap[dto.environment];
//   //   const integrationStatus = this.statusMap[dto.integrationStatus];

//   //     if (!environment) throw new RpcException('Invalid environment ID');
//   //   if (!integrationStatus) throw new RpcException('Invalid status ID');

//   //   try {
//   //     if (!dto.gInsurerId) {
//   //       throw new RpcException("Missing required field 'gInsurerId'.");
//   //     }
//   // const result =  await this.grpcValidator.verify(
//   //       'masters',
//   //       'GetInsurer',
//   //       { id: dto.gInsurerId },
//   //       'insurer master',
//   //       { returnData: true }        
//   //     );
    
//   //     const registry = await this.prisma.insurerRegistry.create({
//   //       data: {
//   //         gInsurerId: dto.gInsurerId,
//   //         environment,
//   //         integrationStatus,
//   //         lastCheckedAt: dto.lastCheckedAt,
//   //         onboardedAt: dto.onboardedAt,
//   //         notes: dto.notes,
//   //         active: dto.active ?? true,
//   //         createdBy: dto.createdBy,
//   //       },
//   //     });

//   //     return registry;
//   //   } catch (error) {
//   //     console.log(error, 'InsurerRegistry');
//   //   }
//   // }

//   async getInsurerRegistry(id: string) {
//     try {
//       if (!id) {
//         throw new RpcException({
//           code: grpc.status.INVALID_ARGUMENT,
//           message: 'InsurerRegistry ID is required.',
//         });
//       }

//       const record = await this.prisma.insurerRegistry.findFirst({
//         where: { id, deleted: false },
//       });

//       if (!record) {
//         throw new RpcException(`Active InsurerRegistry with ID ${id} not found or deleted.`);
//       }

//       const generalInsurer = await this.grpcValidator.verify(
//         'master', // service name
//         'GetGeneralInsurerById', // RPC method
//         { id: record.gInsurerId }, // payload
//         'GeneralInsurer' // expected response type
//       );

//       return {
//         ...record,
//         generalInsurer,
//       };
//     } catch (error) {
//       console.log(error, 'InsurerRegistry');
//     }
//   }

//   async updateInsurerRegistry(dto: { id: string } & UpdateInsurerRegistryDto) {
//     try {
//       if (!dto.id) {
//         throw new BadRequestException('InsurerRegistry ID is required.');
//       }

//       const existing = await this.prisma.insurerRegistry.findUnique({
//         where: { id: dto.id },
//       });

//       if (!existing) {
//         throw new NotFoundException(`InsurerRegistry with ID ${dto.id} not found.`);
//       }

//       let updateData: any = { ...dto };

//       if (dto.gInsurerId && dto.gInsurerId !== existing.gInsurerId) {
//         const insurer = await this.prisma.insurerRegistry.findUnique({
//           where: { id: dto.gInsurerId },
//         });

//         if (!insurer) {
//           throw new RpcException(`Invalid 'gInsurerId': ${dto.gInsurerId}. Related General Insurer not found.`);
//         }

//         updateData.gInsurerId = dto.gInsurerId;
//       }

//       return await this.prisma.insurerRegistry.update({
//         where: { id: dto.id },
//         data: updateData,
//       });
//     } catch (error) {
//       console.log(error, 'InsurerRegistry');
//     }
//   }

// async listInsurerRegistry(filters: {
//   page: number;
//   limit: number;
//   searchTerm?: string;
//   sortBy?: string;
//   sortOrder?: 'asc' | 'desc';
//   active?: boolean;
//   deleted?: boolean;
//   environment?: number;
//   integrationStatus?: number;
//   dropdown?: boolean;
// }) {
//   const {
//     page,
//     limit,
//     searchTerm,
//     sortBy = 'createdAt',
//     sortOrder = 'desc',
//     active,
//     deleted = false,
//     environment,
//     integrationStatus,
//     dropdown = false,
//   } = filters;

//   const skip = (page - 1) * limit;

//   const allowedSortFields = ['createdAt', 'updatedAt', 'gInsurerId', 'environment'];
//   const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
//   const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc';

//   const where: any = { deleted };
//   if (active !== undefined) where.active = active;
//   if (environment !== undefined) where.environment = environment;
//   if (integrationStatus !== undefined) where.integrationStatus = integrationStatus;
//   if (searchTerm) where.notes = { contains: searchTerm, mode: 'insensitive' };

//   const selectFields = dropdown
//     ? { id: true, gInsurerId: true, environment: true }
//     : {
//         id: true,
//         gInsurerId: true,
//         environment: true,
//         integrationStatus: true,
//         active: true,
//         deleted: true,
//         createdAt: true,
//         updatedAt: true,
//         notes: true,
//         onboardedAt: true,
//       };

//   const [items, totalItems] = await Promise.all([
//     this.prisma.insurerRegistry.findMany({
//       skip,
//       take: limit,
//       where,
//       orderBy: { [orderField]: orderDirection },
//       select: selectFields,
//     }),
//     this.prisma.insurerRegistry.count({ where }),
//   ]);

//   // Enrich items with gRPC data safely
//   const enrichedItems = await Promise.all(
//     items.map(async (item) => {
//       let generalInsurer: any = null;
//       try {
//         generalInsurer = await this.grpcValidator.verify(
//           'masters',
//           'GetGeneralInsurerById',
//           { id: item.gInsurerId },
//           'GeneralInsurer',
//           { returnData: true }
//         );
//       } catch {
//         generalInsurer = null;
//       }

//       // Apply searchTerm filtering safely
//       if (
//         searchTerm &&
//         generalInsurer?.companyName &&
//         !generalInsurer.companyName.toLowerCase().includes(searchTerm.toLowerCase()) &&
//         !item.notes?.toLowerCase().includes(searchTerm.toLowerCase())
//       ) {
//         return null;
//       }

//       return {
//         id: item.id,
//         g_insurer_id: item.gInsurerId,
//         environment: item.environment,
//         integration_status: item.integrationStatus,
//         last_checked_at: toGrpcTimestamp(item.updatedAt),
//         notes: item.notes || '',
//         onboarded_at: toGrpcTimestamp(item.onboardedAt),
//         active: item.active,
//         deleted: item.deleted,
//         created_at: toGrpcTimestamp(item.createdAt),
//         updated_at: toGrpcTimestamp(item.updatedAt),
//         deleted_at: null,
//         created_by: (item as any).createdBy || '',
//         updated_by: (item as any).updatedBy || '',
//         deleted_by: null,
//         generalInsurer, // optional field
//       };
//     })
//   );

//   const finalItems = enrichedItems.filter(Boolean);

//   return {
//     insurer_registries: finalItems,
//     total_count: totalItems,
//     page,          // matches proto
//     page_size: limit,
//   };
// }




//   async deleteInsurerRegistry(id: string) {
//     const existing = await this.prisma.insurerRegistry.findUnique({ where: { id } });

//     if (!existing) {
//       throw new RpcException(`InsurerRegistry with ID ${id} not found.`);
//     }

//     if (existing.deleted) {
//       throw new RpcException(`InsurerRegistry with ID ${id} is already deleted.`);
//     }

//     await this.prisma.insurerRegistry.update({
//       where: { id },
//       data: { deleted: true },
//     });

//     return {};
//   }
// }
