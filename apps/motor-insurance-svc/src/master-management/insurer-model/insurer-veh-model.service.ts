import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerMakeDto, UpdateInsurerMakeDto } from '../model/dtos/insurer-make.dto';

@Injectable()
export class InsurerModelService {
  constructor(private readonly prisma: PrismaService) {}

  async createModel(dto: CreateInsurerMakeDto) {
    try {
      return await this.prisma.insurerMake.create({ data: dto });
    } catch (error) {
      throw new RpcException(error.message);
    }
  }

  async getModel(id: string) {
    const make = await this.prisma.insurerMake.findUnique({ where: { id: id } });
    if (!make) throw new RpcException(`Insurer Make with ID ${id} not found`);
    return make;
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
      dropdown = false,
    } = filters;
    const skip = (page - 1) * limit;
  
     const allowedSortFields = ['name', 'createdAt', 'updatedAt'];
    const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc'; 
        const where: any = { deleted : false};
  
          if (active !== undefined) where.active = active;
    if (searchTerm) where.name = { contains: searchTerm, mode: 'insensitive' };

        const selectFields = dropdown
      ? {
        id: true,
        iplInsurerId : true,
        iplModelId : true,
        insurerModelId : true,
        insurerMakeId : true,
        name: true,
      }
      : {
        id: true,
        iplInsurerId: true,
        iplModelId: true,
        insurerModelId : true,
        insurerMakeId : true,
        name : true,
        active: true,
        deleted: true,
        createdBy: true,
        updatedBy: true,
        createdAt: true,
        updatedAt: true,
      };

    const [items, totalItems] = await Promise.all([
      this.prisma.insurerMake.findMany({ skip, take: limit, where , orderBy : {[orderField] : orderDirection}, select : selectFields }),
      this.prisma.insurerMake.count({where}),
    ]);

    return { items, totalItems };
  }

  async updateModel(id: string, dto: UpdateInsurerMakeDto) {
    const existing = await this.prisma.insurerMake.findUnique({ where: { id: id } });
    if (!existing) throw new RpcException(`Insurer Make with ID ${id} not found`);

    return this.prisma.insurerMake.update({
      where: { id: id },
      data: dto,
    });
  }

  async deleteModel(id: string) {
    const existing = await this.prisma.insurerMake.findUnique({ where: { id: id } });
    if (!existing) throw new RpcException(`Insurer Make with ID ${id} not found`);

    await this.prisma.insurerMake.update({
      where: { id: id },
      data: { deleted: true },
    });

    return {};
  }
}
