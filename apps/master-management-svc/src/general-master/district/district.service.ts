import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateGeneralDistrictDto, SearchGeneralDistrictDto, UpdateGeneralDistrictDto } from './dto/district.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class DistrictService {
    constructor(
          private readonly prisma: PrismaService
        ) { }
 async createGeneralDistrict(dto: CreateGeneralDistrictDto) {
    try {
      const iplDistrictId = await generateIplId({
        prefixSource: dto.name,
        model: this.prisma.generalDistrict,
        fieldName: 'iplDistrictId',
      });

      // Create the record
      return await this.prisma.generalDistrict.create({
        data: {
          stateId: dto.stateId,
          name: dto.name,
          iplStateId: dto.iplStateId,
          displayName: dto.displayName,
          active: dto.active ?? true,
          createdBy: dto.createdBy,
          iplDistrictId,
        },
      });
    } catch (error: any) {
      if (error.code === 'P2002') {
        // Unique constraint violation
        const target = Array.isArray(error.meta?.target)
          ? (error.meta?.target as string[]).join(', ')
          : 'field';

        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `GeneralDistrict with this ${target} already exists`,
        });
      }

      if (error.code === 'P2003') {
        // Foreign key violation
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Referenced state with ID ${dto.stateId} does not exist`,
        });
      }

      // Fallback for other errors
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Internal server error',
      });
    }
  }


 async listDistrictAll() {
  const districts = await this.prisma.generalDistrict.findMany({
    include: { state: true }, // ✅ pull in state details
  });

  if (districts.length === 0) throw new NotFoundException('No District value found');

  return {
    items: districts.map(d => ({
      id: d.id,
      iplDistrictId: d.iplDistrictId,
      iplStateId: d.iplStateId,
      stateId: d.stateId,
      name: d.name,
      displayName: d.displayName,
      active: d.active,
      createdBy: d.createdBy,
      updatedBy: d.updatedBy,
      deleted: d.deleted,
      state: d.state
        ? {
            id: d.state.id,
            iplStateId: d.state.iplStateId,
            name: d.state.name,
            code: d.state.code,
            displayName: d.state.displayName,
          }
        : null,
    })),
  };
}

 async getDistrict(id: string) {
  const district = await this.prisma.generalDistrict.findUnique({
    where: { id },
    include: { state: true },
  });

  if (!district) throw new NotFoundException(`District with ID ${id} not found`);

  return {
    id: district.id,
    iplDistrictId: district.iplDistrictId,
    iplStateId: district.iplStateId,
    stateId: district.stateId,
    name: district.name,
    displayName: district.displayName,
    active: district.active,
    createdBy: district.createdBy,
    updatedBy: district.updatedBy,
    deleted: district.deleted,
    state: district.state
      ? {
          id: district.state.id,
          iplStateId: district.state.iplStateId,
          name: district.state.name,
          code: district.state.code,
          displayName: district.state.displayName,
        }
      : null,
  };
}

  async listDistrict(
  page: number,
  limit: number,
  filters: {
    name?: string;
    displayName?: string;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
  }
): Promise<{ items: any[]; total: number }> {
  const where: any = {};

  if (filters.name) {
    where.name = { contains: filters.name, mode: 'insensitive' };
  }
  if (filters.displayName) {
    where.displayName = { contains: filters.displayName, mode: 'insensitive' };
  }
  if (filters.active !== undefined) {
    where.active = filters.active;
  }
  if (filters.createdBy) {
    where.createdBy = filters.createdBy;
  }
  if (filters.updatedBy) {
    where.updatedBy = filters.updatedBy;
  }
  if (filters.deleted !== undefined) {
    where.deleted = filters.deleted;
  }

  const [districts, total] = await this.prisma.$transaction([
    this.prisma.generalDistrict.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { state: true }, // ✅ include state details
    }),
    this.prisma.generalDistrict.count({ where }),
  ]);

  const items = districts.map(d => ({
    id: d.id,
    iplDistrictId: d.iplDistrictId,
    iplStateId: d.iplStateId,
    stateId: d.stateId,
    name: d.name,
    displayName: d.displayName,
    active: d.active,
    createdBy: d.createdBy,
    updatedBy: d.updatedBy,
    deleted: d.deleted,
    state: d.state
      ? {
          id: d.state.id,
          iplStateId: d.state.iplStateId,
          name: d.state.name,
          code: d.state.code,
          displayName: d.state.displayName,
        }
      : null,
  }));

  return { items, total };
}

  async updateDistrict(id: string, dto: UpdateGeneralDistrictDto) {
    const existing = await this.prisma.generalDistrict.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `District with ID ${id} not found`,
      });
    }

    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.generalDistrict.findFirst({
        where: {
          name: dto.name,
          deleted: false,
          NOT: { id },
        },
      });

      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `District with name "${dto.name}" already exists`,
        });
      }
    }

    return this.prisma.generalDistrict.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        displayName: dto.displayName ?? existing.displayName,
        active: dto.active ?? existing.active,
      },
    });
  }


  async deleteDistrict(id: string) {

    const existing = await this.prisma.generalDistrict.findUnique({
      where: { id },
    });

    if (!existing) throw new NotFoundException(`District with ID ${id} not found`);

    await this.prisma.generalDistrict.delete({
      where: { id },
    });

    return { message: `District with ID ${id} deleted successfully` };
  }

 async districtSearch(dto: SearchGeneralDistrictDto) {
  const { page = 1, limit = 10, search } = dto;
  const skip = (page - 1) * limit;

  const where: any = { deleted: false };

  if (search && search.trim() !== '') {
    const term = search.trim();
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [districts, total] = await this.prisma.$transaction([
    this.prisma.generalDistrict.findMany({
      skip,
      take: limit,
      where,
      orderBy: { createdAt: 'desc' },
      include: { state: true }, // ✅ include state details
    }),
    this.prisma.generalDistrict.count({ where }),
  ]);

  return {
    items: districts.map(d => ({
      id: d.id,
      iplDistrictId: d.iplDistrictId,
      iplStateId: d.iplStateId,
      stateId: d.stateId,
      name: d.name,
      displayName: d.displayName,
      active: d.active,
      createdBy: d.createdBy,
      updatedBy: d.updatedBy,
      deleted: d.deleted,
      state: d.state
        ? {
            id: d.state.id,
            iplStateId: d.state.iplStateId,
            name: d.state.name,
            code: d.state.code,
            displayName: d.state.displayName,
          }
        : null,
    })),
    total,
    page,
    limit,
  };
}

}
