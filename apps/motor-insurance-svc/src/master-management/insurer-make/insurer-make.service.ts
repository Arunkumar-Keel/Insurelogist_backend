import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerMakeDto, UpdateInsurerMakeDto } from '../model/dtos/insurer-make.dto';

@Injectable()
export class InsurerMakeService {
  constructor(private readonly prisma: PrismaService) {}

  async createMake(dto: CreateInsurerMakeDto) {
    try {
      return await this.prisma.insurerMake.create({ 
        data: {
          gInsurerId: dto.gInsurerId,
          mMakeId: dto.mMakeId,
          code: dto.code,
          name: dto.name,
          isActive: dto.isActive ?? true,
        }
      });
    } catch (error) {
      throw new RpcException(error.message);
    }
  }

  async getMake(id: string) {
    const make = await this.prisma.insurerMake.findUnique({ 
      where: { id } 
    });
    if (!make) throw new RpcException(`Insurer Make with ID ${id} not found`);
    return make;
  }

  async listMakes(filters: {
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
    
    // Map query params to schema fields
    const where: any = { isDeleted: deleted };

    if (active !== undefined) where.isActive = active;
    if (searchTerm) where.name = { contains: searchTerm, mode: 'insensitive' };

    const selectFields = dropdown
      ? {
          id: true,
          gInsurerId: true,
          mMakeId: true,
          code: true,
          name: true,
        }
      : {
          id: true,
          gInsurerId: true,
          mMakeId: true,
          code: true,
          name: true,
          isActive: true,
          isDeleted: true,
          createdBy: true,
          updatedBy: true,
          createdAt: true,
          updatedAt: true,
        };

    const [items, totalItems] = await Promise.all([
      this.prisma.insurerMake.findMany({ 
        skip, 
        take: limit, 
        where,  
        orderBy: { [orderField]: orderDirection }, 
        select: selectFields 
      }),
      this.prisma.insurerMake.count({ where: { isDeleted: false } }),
    ]);

    return { items, totalItems };
  }

  async updateMake(id: string, dto: UpdateInsurerMakeDto) {
    const existing = await this.prisma.insurerMake.findUnique({ 
      where: { id } 
    });
    if (!existing) throw new RpcException(`Insurer Make with ID ${id} not found`);

    return this.prisma.insurerMake.update({
      where: { id },
      data: dto,
    });
  }

  async deleteMake(ids: string[]) {
    const existing = await this.prisma.insurerMake.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });

    if (existing.length !== ids.length) {
      const foundIds = existing.map(item => item.id);
      const notFound = ids.filter(id => !foundIds.includes(id));
      throw new RpcException(
        `Insurer Make(s) with ID(s) ${notFound.join(', ')} not found`
      );
    }
    const result = await this.prisma.insurerMake.updateMany({
      where: { id: { in: ids } },
      data: { isDeleted: true },
    });

    return { deleted: result.count, ids };
  }
}