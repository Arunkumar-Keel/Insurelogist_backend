import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerModelDto, UpdateInsurerModelDto } from '../model/dtos/insurer-veh-model.dto';

@Injectable()
export class InsurerModelService {
  constructor(private readonly prisma: PrismaService) {}

  async createModel(dto: CreateInsurerModelDto) {
    try {
      return await this.prisma.insurerModel.create({ data: dto });
    } catch (error) {
      throw new RpcException(error.message);
    }
  }

  async getModel(id: string) {
    const model = await this.prisma.insurerModel.findUnique({ where: { id } });
    if (!model) throw new RpcException(`Insurer Model with ID ${id} not found`);
    return model;
  }

  async listModel(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    active?: boolean;
    deleted?: boolean;
    dropdown?: boolean;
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
    } = filters;
    const skip = (page - 1) * limit;
  
    const allowedSortFields = ['name', 'createdAt', 'updatedAt'];
    const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc'; 
    
    const where: any = { isDeleted: deleted };
  
    if (active !== undefined) where.isActive = active;
    if (searchTerm) where.name = { contains: searchTerm, mode: 'insensitive' };

    const selectFields = dropdown
      ? {
          id: true,
          gInsurerId: true,
          mModelId: true,
          code: true,
          iMakeId: true,
          name: true,
        }
      : {
          id: true,
          gInsurerId: true,
          mModelId: true,
          code: true,
          iMakeId: true,
          name: true,
          isActive: true,
          isDeleted: true,
          createdBy: true,
          updatedBy: true,
          deletedBy: true,
          createdAt: true,
          updatedAt: true,
        };

    const [items, totalItems] = await Promise.all([
      this.prisma.insurerModel.findMany({ 
        skip, 
        take: limit, 
        where, 
        orderBy: { [orderField]: orderDirection }, 
        select: selectFields 
      }),
      this.prisma.insurerModel.count({ where: { isDeleted: false } }),
    ]);

    return { items, totalItems };
  }

  async updateModel(id: string, dto: UpdateInsurerModelDto) {
    const existing = await this.prisma.insurerModel.findUnique({ where: { id } });
    if (!existing) throw new RpcException(`Insurer Model with ID ${id} not found`);

    return this.prisma.insurerModel.update({
      where: { id },
      data: dto,
    });
  }

  async deleteModel(ids: string[]) {
    const existing = await this.prisma.insurerModel.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });

    if (existing.length !== ids.length) {
      const foundIds = existing.map(item => item.id);
      const notFound = ids.filter(id => !foundIds.includes(id));
      throw new RpcException(
        `Insurer Model(s) with ID(s) ${notFound.join(', ')} not found`
      );
    }

    const result = await this.prisma.insurerModel.updateMany({
      where: { id: { in: ids } },
      data: { isDeleted: true },
    });

    return { deleted: result.count, ids };
  }
}