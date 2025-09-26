import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateKeyValueStoreDto, SearchKeyValueStoreDto, UpdateKeyValueStoreDto } from '../dtos/motor-key-value-store';
import { status } from '@grpc/grpc-js';
import { RpcException } from '@nestjs/microservices';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';

@Injectable()
export class MotorKeyValueStoreService {
 constructor(
     private readonly prisma: PrismaService
   ) { }
  

  async createKeyValueStore(dto: CreateKeyValueStoreDto) {
     try {
       // Optional: Validate category exists first
       const category = await this.prisma.motorKeyValueCategory.findUnique({
         where: { id: dto.categoryId },
       });
       if (!category) {
         throw new RpcException({
           code: status.NOT_FOUND,
           message: `Category with ID ${dto.categoryId} not found`,
         });
       }
 
       const iplId = await generateIplId({
         prefixSource: dto.keyName,
         model: this.prisma.motorKeyValueStore,
         fieldName: 'iplId',
       });
 
       return await this.prisma.motorKeyValueStore.create({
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
 
 
  async listKeyValueStore() {
   const items = await this.prisma.motorKeyValueStore.findMany({
     include: {
       category: true, // Include associated category details
     },
   });
 
   if (items.length === 0) throw new NotFoundException('No category key value found');
 
   // Optional: format the response to include category details neatly
   const formattedItems = items.map(item => ({
     id: item.id,
     keyName: item.keyName,
     iplId: item.iplId,
     sortOrder: item.sortOrder,
     active: item.active,
     parentKeyId: item.parentKeyId ?? null,
     category: {
       id: item.category.id,
       name: item.category.categoryName,
       iplIdFormat: item.category.iplIdFormat,
       description: item.category.description,
     },
   }));
 
   return { items: formattedItems };
 }
 
 
  async getKeyValueStore(id: string) {
   const keyValue = await this.prisma.motorKeyValueStore.findUnique({
     where: { id },
     include: {
       category: true, // This will fetch the entire category row
     },
   });
 
   if (!keyValue) {
     throw new NotFoundException(`Key Value with ID ${id} not found`);
   }
 
   // Return keyValue along with category details in a cleaner format
   return {
     id: keyValue.id,
     keyName: keyValue.keyName,
     iplId: keyValue.iplId,
     sortOrder: keyValue.sortOrder,
     active: keyValue.active,
     category: {
       id: keyValue.category.id,
       name: keyValue.category.categoryName,
       iplIdFormat: keyValue.category.iplIdFormat,
       description: keyValue.category.description,
     },
   };
 }
 
 
   async listKeyValueStoreAll(
   page: number,
   limit: number,
   filters: Record<string, any>
 ) {
   const skip = (page - 1) * limit;
 
   const where: any = { deleted: false, ...filters };
 
   if (filters.keyName) {
     where.keyName = { contains: filters.keyName, mode: 'insensitive' };
   }
   if (filters.categoryId) {
     where.categoryId = filters.categoryId.trim();
   }
 
   const [items, total] = await this.prisma.$transaction([
     this.prisma.motorKeyValueStore.findMany({
       skip,
       take: limit,
       where,
       orderBy: { createdAt: 'desc' },
       include: { category: true }, // Include category details
     }),
     this.prisma.motorKeyValueStore.count({ where }),
   ]);
 
   // Format items to include category info neatly
   const formattedItems = items.map(item => ({
     id: item.id,
     keyName: item.keyName,
     iplId: item.iplId,
     sortOrder: item.sortOrder,
     active: item.active,
     parentKeyId: item.parentKeyId ?? null,
     category: item.category
       ? {
           id: item.category.id,
           name: item.category.categoryName,
           iplIdFormat: item.category.iplIdFormat,
           description: item.category.description,
         }
       : null,
   }));
 
   return { items: formattedItems, total, page, limit };
 }
 
 
 
   async updateKeyValueStore(id: string, dto: UpdateKeyValueStoreDto) {
     try {
       const existing = await this.prisma.motorKeyValueStore.findUnique({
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
         const duplicate = await this.prisma.motorKeyValueStore.findFirst({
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
 
       return await this.prisma.motorKeyValueStore.update({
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
 
 
   async deletekeyValueStore(id: string) {
 
     const existingCategoryKeyValue = await this.prisma.motorKeyValueStore.findUnique({
       where: { id },
     });
 
     if (!existingCategoryKeyValue) throw new NotFoundException(`Category Key Value with ID ${id} not found`);
 
     await this.prisma.motorKeyValueStore.delete({
       where: { id },
     });
 
     return { message: `Category Key Value with ID ${id} deleted successfully` };
   }
 
   async keyValueStoreSearch(dto: SearchKeyValueStoreDto) {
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
       this.prisma.motorKeyValueStore.findMany({
         skip,
         take: limit,
         where,
         orderBy: { createdAt: 'desc' },
       }),
       this.prisma.motorKeyValueStore.count({ where }),
     ]);
 
     return { items, total, page, limit };
   }
 
}
