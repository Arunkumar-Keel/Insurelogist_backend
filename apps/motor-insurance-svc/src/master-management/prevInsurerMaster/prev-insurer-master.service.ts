import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreatePreviousInsurerMasterDto,
  UpdatePreviousInsurerMasterDto,
} from '../model/dtos/prev-insurer-master.dto';
import { RpcException } from '@nestjs/microservices';
import { BusinessType } from '../../../../../libs/shared/src/enums/business-type.enum';

@Injectable()
export class InsurerPreviousInsurerService {
  constructor(private readonly prisma: PrismaService) {}

  async createPreviousInsurer(dto: CreatePreviousInsurerMasterDto) {
    return this.prisma.insurerPreviousInsurer.create({
      data: {
        gInsurerId: dto.gInsurerId,
        gPrevInsId: dto.gPrevInsId,
        code: dto.code,
        prevInsurerName: dto.prevInsurerName,
        businessType: dto.businessType,
        isActive: dto.isActive ?? true,
        createdBy: dto.createdBy,
      },
    });
  }

  async getPreviousInsurer(id: string) {
    const insurer = await this.prisma.insurerPreviousInsurer.findUnique({
      where: { id },
    });
    if (!insurer)
      throw new RpcException(`Previous Insurer with ID ${id} not found`);
    return insurer;
  }

  async updatePreviousInsurer(dto: { id: string } & UpdatePreviousInsurerMasterDto) {
    const existing = await this.prisma.insurerPreviousInsurer.findUnique({
      where: { id: dto.id },
    });
    if (!existing)
      throw new RpcException(`Previous Insurer with ID ${dto.id} not found`);

    return this.prisma.insurerPreviousInsurer.update({
      where: { id: dto.id },
      data: { ...dto, id: undefined },
    });
  }

  async listPreviousInsurers(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    active?: boolean;
    deleted?: boolean;
    dropdown?: boolean;
    businessType?: BusinessType;
  }) {
    const {
      page,
      limit,
      searchTerm,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      active,
      deleted = false,
      dropdown = false,
      businessType,
    } = filters;
    const skip = (page - 1) * limit;
    const allowedSortFields = ['createdAt', 'updatedAt'];
    const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc';

    const where: any = {};

    if (active !== undefined) where.isActive = active;
    if (deleted !== undefined) where.isDeleted = deleted;
    if (businessType) where.businessType = businessType;
    
    if (searchTerm) {
      where.OR = [
        { prevInsurerName: { contains: searchTerm, mode: 'insensitive' } },
        { code: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    const selectFields = dropdown
      ? {
          id: true,
          gInsurerId: true,
          gPrevInsId: true,
          code: true,
          prevInsurerName: true,
          businessType: true,
        }
      : {
          id: true,
          gInsurerId: true,
          gPrevInsId: true,
          code: true,
          prevInsurerName: true,
          businessType: true,
          isActive: true,
          isDeleted: true,      
          createdBy: true,
          updatedBy: true,
          deletedBy: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,        
        };

    const [items, totalItems] = await Promise.all([
      this.prisma.insurerPreviousInsurer.findMany({
        skip,
        take: limit,
        where,
        orderBy: { [orderField]: orderDirection },
        select: selectFields,
      }),
      this.prisma.insurerPreviousInsurer.count({ where }),
    ]);

    return { items, totalItems };
  }

  async deletePreviousInsurer(ids: string[]) {
    if (!ids || ids.length === 0) {
      throw new RpcException('No IDs provided for deletion');
    }
    
    const existingRecords = await this.prisma.insurerPreviousInsurer.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });
    
    if (existingRecords.length !== ids.length) {
      const foundIds = existingRecords.map((record) => record.id);
      const missingIds = ids.filter((id) => !foundIds.includes(id));
      throw new RpcException(
        `Previous Insurers with IDs ${missingIds.join(', ')} not found`
      );
    }

    await this.prisma.insurerPreviousInsurer.updateMany({
      where: { id: { in: ids } },
      data: {
        isDeleted: true,
        deletedAt: new Date(),  
      },
    });
    
    return { message: 'Previous Insurer deleted successfully' };
  }
}