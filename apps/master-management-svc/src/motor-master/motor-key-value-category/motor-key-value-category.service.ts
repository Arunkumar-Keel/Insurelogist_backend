import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateKeyValueCategoryDto, UpdateKeyValueCategoryDto } from './dto/motor-key-value-category.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class MotorKeyValueCategoryService {
   constructor(
      private readonly prisma: PrismaService
    ) { }
  async createCategory(dto: CreateKeyValueCategoryDto) {
     try {
       // Generate the auto-increment ID dynamically
       const iplIdFormat = await generateIplId({
         prefixSource: dto.categoryName,
         model: this.prisma.motorKeyValueCategory,
         fieldName: 'iplIdFormat',
       });
 
       return await this.prisma.motorKeyValueCategory.create({
         data: {
           categoryName: dto.categoryName,
           iplIdFormat,
           description: dto.description,
           active: dto.active ?? true,
         },
       });
     } catch (err: any) {
       if (err.code === 'P2002') {
         // Unique constraint error
         throw new RpcException({
           code: status.ALREADY_EXISTS,
           message: `Category with this ${err.meta?.target?.join(', ')} already exists`,
         });
       }
 
       // fallback for unknown errors
       throw new RpcException({
         code: status.INTERNAL,
         message: err.message || 'Internal server error',
       });
     }
   }
 
 
 
   async listCategoryKeyValue() {
     const category = await this.prisma.motorKeyValueCategory.findMany();
 
     if (category.length === 0) throw new NotFoundException('No category key value found');
 
     return { items: category };
   }
 
   async getCategoryKeyValue(id: string) {
     const category = await this.prisma.motorKeyValueCategory.findUnique({
       where: { id },
     });
     if (!category) throw new NotFoundException(`Category Key Value with ID ${id} not found`);
     return category;
   }
   async listCategoryValue(pagination: {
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
       entityName: 'MotorkeyValueCategory', 
       filters,
       sortBy,
       sortOrder,
       searchTerm,
       page,
       limit,
       dropdown,
     });
   
     const query: any = { where, orderBy };
   
     if (dropdown && select) {
       query.select = select;
     }
   
     if (!dropdown) {
       if (take) query.take = take;
       if (skip) query.skip = skip;
     }
   
     const [items, total] = await this.prisma.$transaction([
       this.prisma.motorKeyValueCategory.findMany(query),
       this.prisma.motorKeyValueCategory.count({ where }),
     ]);
   
     return {
       items,
       total,
       page: dropdown ? 0 : page, 
       limit: dropdown ? items.length : limit,
     };
   }
   async updateCategoryKeyValue(id: string, dto: UpdateKeyValueCategoryDto) {
     const existing = await this.prisma.motorKeyValueCategory.findUnique({
       where: { id },
     });
 
     if (!existing) {
       throw new RpcException({
         code: status.NOT_FOUND,
         message: `Category with ID ${id} not found`,
       });
     }
 
     try {
       // Check for duplicate categoryName if it's changing
       if (dto.categoryName && dto.categoryName !== existing.categoryName) {
         const duplicate = await this.prisma.motorKeyValueCategory.findUnique({
           where: { categoryName: dto.categoryName },
         });
         if (duplicate) {
           throw new RpcException({
             code: status.ALREADY_EXISTS,
             message: `Category name "${dto.categoryName}" already exists`,
           });
         }
       }
 
       return await this.prisma.motorKeyValueCategory.update({
         where: { id },
         data: {
           categoryName: dto.categoryName ?? existing.categoryName,
           iplIdFormat: dto.iplIdFormat ?? existing.iplIdFormat,
           description: dto.description ?? existing.description,
           active: dto.active ?? existing.active,
         },
       });
     } catch (err: any) {
       // fallback for unexpected errors
       throw new RpcException({
         code: status.INTERNAL,
         message: err.message || 'Internal server error',
       });
     }
   }
 
 
 
   async deleteCategorykeyValue(ids: string[] | string) {
     const idArray = Array.isArray(ids) ? ids : [ids];
    const existingCategory = await this.prisma.motorKeyValueCategory.findMany({
      where: { 
      id: { in: idArray },
      deleted: false 
    },
    });
const foundIds = existingCategory.map(keyvalue => keyvalue.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Key Value Category with IDs ${notFoundIds.join(', ')} not found or already deleted`,
    });
  }

    // Soft delete instead of hard delete
    await this.prisma.motorKeyValueCategory.updateMany({
      where: { 
      id: { in: foundIds } 
    },     data: { 
      deleted: true,
      updatedAt: new Date() 
    },
    });
 
     return { message: `Deleted successfully` };
   }
 
 
}
