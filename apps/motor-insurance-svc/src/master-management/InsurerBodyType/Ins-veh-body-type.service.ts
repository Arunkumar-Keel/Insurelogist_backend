import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerVehBodyTypeDto, UpdateInsurerVehBodyTypeDto } from '../model/dtos/insurer-veh-body-type.dto';


@Injectable()
export class InsurerVehicleBodyTypeService {
  constructor(private readonly prisma: PrismaService) {}

  async createVehicleBodyType(dto: CreateInsurerVehBodyTypeDto) {
    return this.prisma.insurerBodyType.create({
      data: {
        iplInsurerId: dto.iplInsurerId,
        iplBodyTypeId: dto.iplBodyTypeId,
        insurerBodyTypeId: dto.insurerBodyTypeId,
        name: dto.name,
        active: dto.active ?? true,
        deleted: dto.deleted ?? false,
        createdBy: dto.createdBy,
      },
    });
  }

  async getVehicleBodyType(id: string) {
    const BodyType = await this.prisma.insurerBodyType.findUnique({
      where: { id },
    });
    if (!BodyType) throw new NotFoundException(`vehicle body type with ID ${id} not found`);
    return BodyType;
  }

  async updateVehicleBodyType(dto: { id: string } & UpdateInsurerVehBodyTypeDto) {
    const existing = await this.prisma.insurerBodyType.findUnique({
      where: { id: dto.id },
    });
    if (!existing) throw new NotFoundException(`vehicle body type with ID ${dto.id} not found`);

    return this.prisma.insurerBodyType.update({
      where: { id: dto.id },
      data: { ...dto, id: undefined },
    });
  }

  async listVehicleBodyType(filters: {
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
        iplBodyTypeId : true,
        insurerBodyTypeId : true,
        name: true,
      }
      : {
        id: true,
        iplInsurerId : true,
        iplBodyTypeId : true,
        insurerBodyTypeId : true,
        name: true,
        active: true,
        deleted: true,
        createdBy: true,
        updatedBy: true,
        createdAt: true,
        updatedAt: true,
      };

    const [items, totalItems] = await Promise.all([
      this.prisma.insurerBodyType.findMany({
        skip,
        take: limit,
        where: { deleted: false },
        orderBy: { [orderField]: orderDirection}, select : selectFields
      }),
      this.prisma.insurerBodyType.count({ where: { deleted: false } }),
    ]);

    return { items, totalItems };
  }

  async deleteVehicleBodyType(id: string) {
    const existing = await this.prisma.insurerBodyType.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`vehicle body type with ID ${id} not found`);

    await this.prisma.insurerBodyType.delete({ where: { id } });
    return {};
  }
}
