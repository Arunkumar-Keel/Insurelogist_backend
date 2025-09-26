import { status } from '@grpc/grpc-js';
import { Injectable, NotFoundException } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { CreateGeneralFinancerListDto, UpdateGeneralFinancerListDto,SearchGeneralFinancerListDto } from './dto/general-financer-list-master.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class GeneralFinancerListMasterService {
   constructor(
      private readonly prisma: PrismaService
    ) { }
 
   async createGeneralFinancerListMaster(dto: CreateGeneralFinancerListDto) {
   try {
     const iplFinancerId = await generateIplId({
       prefixSource: dto.name,
       model: this.prisma.generalFinancerList,
       fieldName: 'iplFinancerId',
     });
 
     const financer = await this.prisma.generalFinancerList.create({
       data: {
         iplFinancerId,
         name: dto.name,
         sortOrder: dto.sortOrder ?? 0,
         active: dto.active ?? true,
       },
     });
 
     return financer;
   } catch (error: any) {
     throw new RpcException({
       code: status.INTERNAL,
       message: error.message || "Internal server error",
     });
   }
 }
 
   async listGeneralFinancerListMasterAll() {
   const financer = await this.prisma.generalFinancerList.findMany();
 
   if (financer.length === 0) throw new NotFoundException('No Financer List Master value found');
 
   return { items: financer };
 }
   async getGeneralFinancerListMaster(id: string) {
     const financer = await this.prisma.generalFinancerList.findUnique({
       where: { id },
     });
     if (!financer) throw new NotFoundException(`Financer List Master  with ID ${id} not found`);
     return financer;
   }
 
 async listGeneralFinancerListMaster(
   page: number,
   limit: number,
   filters: {
     active?: boolean;
     deleted?: boolean;
     createdBy?: string;
     updatedBy?: string;
     name?: string; 
   },
   sort?: number 
 ): Promise<{ items: any[]; total: number }> {
   const where: any = {};
 
   // Basic filters
   if (filters.active !== undefined) where.active = filters.active;
   if (filters.deleted !== undefined) where.deleted = filters.deleted;
   if (filters.createdBy) where.createdBy = filters.createdBy;
   if (filters.updatedBy) where.updatedBy = filters.updatedBy;
 
   if (filters.name) {
     where.name = {
       contains: filters.name,
       mode: 'insensitive',
     };
   }
 
   const skip = (page - 1) * limit;
 
   // Decide order direction
   const sortDirection = sort === 1 ? 'desc' : 'asc';
 
   const [items, total] = await this.prisma.$transaction([
     this.prisma.generalFinancerList.findMany({
       where,
       skip,
       take: limit,
       orderBy: [
         { sortOrder: sortDirection }, 
         { name: sortDirection },     
       ],
     }),
     this.prisma.generalFinancerList.count({ where }),
   ]);
 
   return { items, total };
 }
 
 
   async updateGeneralFinancerListMaster(id: string, dto: UpdateGeneralFinancerListDto) {
   const existing = await this.prisma.generalFinancerList.findUnique({ where: { id } });
 
   if (!existing) {
     throw new RpcException({
       code: status.NOT_FOUND,
       message: `Financer List Master with ID ${id} not found`,
     });
   }
 
   return this.prisma.generalFinancerList.update({
     where: { id },
     data: {
       name: dto.name ?? existing.name,
       sortOrder: dto.sortOrder ?? existing.sortOrder,
       active: dto.active ?? existing.active,
       updatedAt: new Date(),
     },
   });
 }
 
 
 
   async deleteGeneralFinancerListMaster(id: string) {
   const existing = await this.prisma.generalFinancerList.findUnique({
     where: { id },
   });
 
   if (!existing) throw new NotFoundException(`Financer List Master with ID ${id} not found`);
 
   await this.prisma.generalFinancerList.delete({
     where: { id },
   });
 
   return { message: `Financer List Master with ID ${id} deleted successfully` };
 }
 
 
   async GeneralFinancerListMasterSearch(dto: SearchGeneralFinancerListDto) {
   const { page = 1, limit = 10, search } = dto;
   const skip = (page - 1) * limit;
   const where: any = { deleted: false };
 
   if (search && search.trim() !== '') {
     const term = search.trim();
     where.OR = [
       { name: { contains: term, mode: 'insensitive' } },
     ];
   }
 
   const [items, total] = await this.prisma.$transaction([
     this.prisma.generalFinancerList.findMany({
       skip,
       take: limit,
       where,
       orderBy: { createdAt: 'desc' },
     }),
     this.prisma.generalFinancerList.count({ where }),
   ]);
 
   return { items, total, page, limit };
 }
 
}
