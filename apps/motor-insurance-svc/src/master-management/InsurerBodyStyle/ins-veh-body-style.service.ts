import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerVehBodyStyleDto, UpdateInsurerVehBodyStyleDto } from '../model/dtos/insurer-bank-style.dto';

@Injectable()
export class InsurerVehicleBodyStyleService {
  constructor(private readonly prisma: PrismaService) {}

  async createVehicleBodyStyle(dto: CreateInsurerVehBodyStyleDto) {
    return this.prisma.insurerBodyStyle.create({
      data: {
        gInsurerId: dto.gInsurerId,
        mBodyStyleId: dto.mBodyStyleId,
        code: dto.code,
        name: dto.name,
        iBodyTypeId: dto.iBodyTypeId,
        isActive: dto.isActive ?? true,
        createdBy: 'useroo1',
      },
    });
  }

  async getVehicleBodyStyle(id: string) {
    const bodyStyle = await this.prisma.insurerBodyStyle.findUnique({
      where: { id, isDeleted: false },
    });
    if (!bodyStyle) throw new NotFoundException(`Vehicle body style with ID ${id} not found`);
    return bodyStyle;
  }

  async updateVehicleBodyStyle(dto: { id: string } & UpdateInsurerVehBodyStyleDto) {
    const existing = await this.prisma.insurerBodyStyle.findUnique({
      where: { id: dto.id, isDeleted: false },
    });
    if (!existing) throw new NotFoundException(`Vehicle body style with ID ${dto.id} not found`);

    return this.prisma.insurerBodyStyle.update({
      where: { id: dto.id },
      data: {
        gInsurerId: dto.gInsurerId,
        mBodyStyleId: dto.mBodyStyleId,
        code: dto.code,
        name: dto.name,
        iBodyTypeId: dto.iBodyTypeId,
        isActive: dto.isActive,
        updatedBy: 'useroo2',
      },
    });
  }

  async listVehicleBodyStyle(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    isActive?: boolean;
    dropdown?: boolean;
  }) {
    const {
      page,
      limit,
      searchTerm,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      isActive,
      dropdown = false,
    } = filters;
    const skip = (page - 1) * limit;

    const allowedSortFields = ['name', 'code', 'createdAt', 'updatedAt'];
    const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc';

    const where: any = { isDeleted: false };

    if (isActive !== undefined) where.isActive = isActive;
    if (searchTerm) {
      where.OR = [
        { name: { contains: searchTerm, mode: 'insensitive' } },
        { code: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    const selectFields = dropdown
      ? {
          id: true,
          code: true,
          name: true,
        }
      : {
          id: true,
          gInsurerId: true,
          mBodyStyleId: true,
          code: true,
          name: true,
          iBodyTypeId: true,
          isActive: true,
          isDeleted: true,
          createdBy: true,
          updatedBy: true,
          createdAt: true,
          updatedAt: true,
          insurerBodyType: { select: { id: true, name: true, code: true } },
        };

    const [items, totalItems] = await Promise.all([
      this.prisma.insurerBodyStyle.findMany({
        skip,
        take: limit,
        where,
        orderBy: { [orderField]: orderDirection },
        select: selectFields,
      }),
      this.prisma.insurerBodyStyle.count({ where }),
    ]);

    return { items, totalItems };
  }

  async deleteVehicleBodyStyle(ids: string[]) {
    // Validate that all IDs exist and are not already deleted
    const existing = await this.prisma.insurerBodyStyle.findMany({
      where: { 
        id: { in: ids },
        isDeleted: false,
      },
      select: { id: true },
    });

    if (existing.length !== ids.length) {
      const foundIds = existing.map(item => item.id);
      const notFoundIds = ids.filter(id => !foundIds.includes(id));
      throw new NotFoundException(
        `Vehicle body style(s) with ID(s) ${notFoundIds.join(', ')} not found or already deleted`
      );
    }

    await this.prisma.insurerBodyStyle.updateMany({
      where: { id: { in: ids } },
      data: { 
        isDeleted: true,
        deletedAt: new Date(),
      },
    });

    return {};
  }
}