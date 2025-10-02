import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateGeneralCoveragesDto, SearchGeneralCoverageDto, UpdateCoveragedto } from './dto/general-coverage.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { AuditLogUtil } from '../../auditlog/auditlog';

@Injectable()
export class GeneralCoverageService {
   constructor(
              private readonly prisma: PrismaService,
               private readonly auditLogUtil: AuditLogUtil,
            ) { }
  async createGeneralCoverage(dto: CreateGeneralCoveragesDto) {
  try {
    const iplCoverageId = await generateIplId({
      prefixSource: dto.name,
      model: this.prisma.generalCoverage,
      fieldName: 'iplCoverageId',
    });
 const coverageType = await this.prisma.generalKeyValueStore.findUnique({
      where: { id: dto.coverageTypeId },
    });
    if (!coverageType) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Referenced coverageTypeId ${dto.coverageTypeId} does not exist`,
      });
    }

    const product = await this.prisma.generalKeyValueStore.findUnique({
      where: { id: dto.productId },
    });
    if (!product) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Referenced productId ${dto.productId} does not exist`,
      });
    }

    const policyType = await this.prisma.generalKeyValueStore.findUnique({
      where: { id: dto.policyTypeId },
    });
    if (!policyType) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Referenced policyTypeId ${dto.policyTypeId} does not exist`,
      });
    }
      // Generate IPL Product ID
    const iplProductId = await generateIplId({
      prefixSource:  'CP', 
      model: this.prisma.generalProductCoverageMap,
      fieldName: 'iplProductId',
    });

    const coverage = await this.prisma.generalCoverage.create({
      data: {
        iplCoverageId,
        name: dto.name,
        description: dto.description,
        autoApply: dto.autoApply,
        mandatory: dto.mandatory,
        iplCoverageTypeId:dto.iplCoverageTypeId,
        coverageTypeId:dto.coverageTypeId,
        active: dto.active ?? true,
      },
    });
     await this.prisma.generalProductCoverageMap.create({
        data: {
          productId: dto.productId,
          coverageId: coverage.id,
          policyTypeId: dto.policyTypeId,
          iplProductId,                    
          iplPolicyTypeId: dto.iplPolicyTypeId ?? '',
        },
      });
 
    // Safe audit logging
    await this.auditLogUtil.log({
      userId: '123',
      action: 'CREATE',
      entity: 'GeneralCoverage',
      ip: '12njn',
    });
    return coverage;
  } catch (error: any) {
  if (error.code === 'P2003') {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: 'Referenced foreign key does not exist (invalid productId, policyTypeId, or coverageTypeId).',
      });
    }    throw new RpcException(error.message || 'Internal server error');
  }
}

 
 
   async listGeneralCoverageAll() {
   const coverage = await this.prisma.generalCoverage.findMany();
   if (coverage.length === 0) throw new NotFoundException('No coverages value found');
 
   return { items: coverage };
 }
   async getGeneralCoverage(id: string) {
     const coverage = await this.prisma.generalCoverage.findUnique({
       where: { id },
     });
console.log(coverage,"vhbbjjn")
     if (!coverage) throw new NotFoundException(`coverages  with ID ${id} not found`);
     return coverage;
   }
 
 async listGeneralCoverage(
   page: number,
   limit: number,
   filters: {
     active?: boolean;
     deleted?: boolean;
     createdBy?: string;
     updatedBy?: string;
     name?: string;
     description?: string;
     autoApply?: boolean;
     mandatory?: boolean;
   },
   sort?: number
 ): Promise<{ items: any[]; total: number }> {
   const where: any = {};
 
   // Apply filters
   if (filters.active !== undefined) where.active = filters.active;
   if (filters.deleted !== undefined) where.deleted = filters.deleted;
   if (filters.createdBy) where.createdBy = filters.createdBy;
   if (filters.updatedBy) where.updatedBy = filters.updatedBy;
   if (filters.autoApply !== undefined) where.autoApply = filters.autoApply;
   if (filters.mandatory !== undefined) where.mandatory = filters.mandatory;
 
   if (filters.name) {
     where.name = {
       contains: filters.name,
       mode: "insensitive",
     };
   }
 
   if (filters.description) {
     where.description = {
       contains: filters.description,
       mode: "insensitive",
     };
   }
 
   const skip = (page - 1) * limit;
 
   // Sorting by name
   const sortDirection = sort === 1 ? "desc" : "asc";
 
   const [items, total] = await this.prisma.$transaction([
     this.prisma.generalCoverage.findMany({
       where,
       skip,
       take: limit,
       orderBy: { name: sortDirection },
     }),
     this.prisma.generalCoverage.count({ where }),
   ]);
 
   return { items, total };
 }
 
 
   async updateGeneralCoverage(id: string, dto: UpdateCoveragedto) {
   const existing = await this.prisma.generalCoverage.findUnique({ where: { id } });
 
   if (!existing) {
     throw new RpcException({
       code: status.NOT_FOUND,
       message: `coverage with ID ${id} not found`,
     });
   }
 
   return this.prisma.generalCoverage.update({
     where: { id },
     data: {
       name: dto.name ?? existing.name,
       description: dto.description ?? existing.description,
       autoApply: dto.autoApply ?? existing.autoApply,
       mandatory: dto.mandatory ?? existing.mandatory,
       active: dto.active ?? existing.active,
       updatedAt: new Date(),
     },
   });
 }
 
 
 
 
   async deleteGeneralCoverage(id: string) {
   const existing = await this.prisma.generalCoverage.findUnique({
     where: { id },
   });
 
   if (!existing) throw new NotFoundException(`coverages with ID ${id} not found`);
 
   await this.prisma.generalCoverage.delete({
     where: { id },
   });
 
   return { message: `coverages with ID ${id} deleted successfully` };
 }
 
 
   async GeneralCoverageSearch(dto: SearchGeneralCoverageDto) {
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
     this.prisma.generalCoverage.findMany({
       skip,
       take: limit,
       where,
       orderBy: { createdAt: 'desc' },
     }),
     this.prisma.generalCoverage.count({ where }),
   ]);
 
   return { items, total, page, limit };
 }
}
