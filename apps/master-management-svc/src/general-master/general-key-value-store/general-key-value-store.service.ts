import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateGeneralKeyValueStoreDto, SearchGeneralKeyValueStoreDto,UpdateGeneralKeyValueStoreDto } from './dto/general-key-value-store.dto';
import { RpcException } from '@nestjs/microservices';
import { Status } from '@grpc/grpc-js/build/src/constants';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class GeneralKeyValueStoreService {
    constructor(
      private readonly prisma: PrismaService
    ) { }
   
  async createGeneralKeyValueStore(dto: CreateGeneralKeyValueStoreDto) {
     try {
       // Optional: Validate category exists first
       const category = await this.prisma.generalKeyValueCategory.findUnique({
         where: { id: dto.categoryId },
       });
       if (!category) {
         throw new RpcException({
           code: Status.NOT_FOUND,
           message: `Category with ID ${dto.categoryId} not found`,
         });
       }
 
       const iplId = await generateIplId({
         prefixSource: dto.keyName,
         model: this.prisma.generalKeyValueStore,
         fieldName: 'iplId',
       });
 
       return await this.prisma.generalKeyValueStore.create({
         data: {
           categoryId: dto.categoryId,
           keyName: dto.keyName,
           iplId,
           parentKeyId: dto.parentKeyId ?? null,
           sortOrder: dto.sortOrder ?? 0,
           active: dto.active ?? true,
         },
       });
     } catch (err: any) {
       // Prisma foreign key constraint
       if (err.code === 'P2003') {
         throw new RpcException({
           code: status.NOT_FOUND,
           message: `Category with ID ${dto.categoryId} does not exist`,
         });
       }
 
       // Other unknown errors
       throw new RpcException({
         code: status.INTERNAL,
         message: err.message || 'Internal server error',
       });
     }
   }
 
 
   async listGeneralKeyValueStore() {
   const stores = await this.prisma.generalKeyValueStore.findMany({
     include: {
       category: true, 
     },
   });
 
   if (stores.length === 0) throw new NotFoundException('No key-value store found');
 
   const items = stores.map((store) => ({
     id: store.id,
     categoryId: store.categoryId,
     keyName: store.keyName,
     parentKeyId: store.parentKeyId,
     sortOrder: store.sortOrder,
     active: store.active,
     category: store.category
       ? { id: store.category.id, categoryName: store.category.categoryName }
       : null,
   }));
 
   return { items };
 }
 
 
   async getGeneralKeyValueStore(id: string) {
   const store = await this.prisma.generalKeyValueStore.findUnique({
     where: { id },
     include: { category: true }, 
   });
 
   if (!store) throw new NotFoundException(`Category Key Value with ID ${id} not found`);
 
   return {
     id: store.id,
     categoryId: store.categoryId,
     keyName: store.keyName,
     iplId: store.iplId,
     parentKeyId: store.parentKeyId,
     sortOrder: store.sortOrder,
     active: store.active,
     category: store.category
       ? { id: store.category.id, categoryName: store.category.categoryName }
       : null,
   };
 }
 
 async listGeneralKeyValueStoreAll(
   page: number,
   limit: number,
   filters: Record<string, any>
 ) {
   const skip = (page - 1) * limit;
 
   const where: any = { deleted: false };
 
   // Apply filters
   if (filters.keyName) {
     where.keyName = { contains: filters.keyName, mode: 'insensitive' };
   }
   if (filters.categoryId) {
     where.categoryId = filters.categoryId.trim();
   }
   if (filters.active !== undefined) where.active = filters.active;
 
   const [items, total] = await this.prisma.$transaction([
     this.prisma.generalKeyValueStore.findMany({
       skip,
       take: limit,
       where,
       orderBy: { createdAt: 'desc' },
       include: { category: true }, 
     }),
     this.prisma.generalKeyValueStore.count({ where }),
   ]);
 
   // Format response
   const responseItems = items.map((store) => ({
     id: store.id,
     categoryId: store.categoryId,
     keyName: store.keyName,
     iplId: store.iplId,
     parentKeyId: store.parentKeyId,
     sortOrder: store.sortOrder,
     active: store.active,
     category: store.category
       ? { id: store.category.id, categoryName: store.category.categoryName }
       : null,
   }));
 
   return { items: responseItems, total, page, limit };
 }
 
 
 
   async updateGeneralKeyValueStore(id: string, dto: UpdateGeneralKeyValueStoreDto) {
     try {
       const existing = await this.prisma.generalKeyValueStore.findUnique({
         where: { id },
       });
 
       if (!existing) {
         throw new RpcException({
           code: status.NOT_FOUND,
           message: `KeyValue Store with ID ${id} not found`,
         });
       }
 
       // Check for duplicates if keyName or categoryId is being updated
       if ((dto.keyName && dto.keyName !== existing.keyName) ||
         (dto.categoryId && dto.categoryId !== existing.categoryId)) {
         const duplicate = await this.prisma.generalKeyValueStore.findFirst({
           where: {
             keyName: dto.keyName ?? existing.keyName,
             categoryId: dto.categoryId ?? existing.categoryId,
           },
         });
         if (duplicate) {
           throw new RpcException({
             code: status.ALREADY_EXISTS,
             message: `Key name "${dto.keyName}" already exists in this category`,
           });
         }
       }
 
       return await this.prisma.generalKeyValueStore.update({
         where: { id },
         data: {
           categoryId: dto.categoryId ?? existing.categoryId,
           keyName: dto.keyName ?? existing.keyName,
           parentKeyId: dto.parentKeyId ?? existing.parentKeyId,
           sortOrder: dto.sortOrder ?? existing.sortOrder,
           active: dto.active ?? existing.active,
         },
       });
     } catch (err: any) {
       if (err instanceof RpcException) throw err;
 
       throw new RpcException({
         code: status.INTERNAL,
         message: err.message || 'Internal server error',
       });
     }
   }
 
 
   async deleteGeneralKeyValueStore(id: string) {
 
     const existingCategoryKeyValue = await this.prisma.generalKeyValueStore.findUnique({
       where: { id },
     });
 
     if (!existingCategoryKeyValue) throw new NotFoundException(`Category Key Value with ID ${id} not found`);
 
     await this.prisma.generalKeyValueStore.delete({
       where: { id },
     });
 
     return { message: `Category Key Value with ID ${id} deleted successfully` };
   }
 
  async GeneralkeyValueStoreSearch(dto: SearchGeneralKeyValueStoreDto) {
   const { page = 1, limit = 10, search } = dto;
   const skip = (page - 1) * limit;
   const where: any = { deleted: false };
 
   if (search && search.trim() !== '') {
     const term = search.trim();
     where.OR = [
       { keyName: { contains: term, mode: 'insensitive' } },
       { iplId: { contains: term, mode: 'insensitive' } },
       { categoryId: { contains: term, mode: 'insensitive' } },
     ];
   }
 
   const [items, total] = await this.prisma.$transaction([
     this.prisma.generalKeyValueStore.findMany({
       skip,
       take: limit,
       where,
       orderBy: { createdAt: 'desc' },
       include: { category: true }, 
     }),
     this.prisma.generalKeyValueStore.count({ where }),
   ]);
 
   // Format response
   const responseItems = items.map((store) => ({
     id: store.id,
     categoryId: store.categoryId,
     keyName: store.keyName,
     iplId: store.iplId,
     parentKeyId: store.parentKeyId,
     sortOrder: store.sortOrder,
     active: store.active,
     category: store.category
       ? { id: store.category.id, categoryName: store.category.categoryName }
       : null,
   }));
 
   return { items: responseItems, total, page, limit };
 }
 
}
