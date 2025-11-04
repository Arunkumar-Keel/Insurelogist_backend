import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerVehBodyStyleDto, UpdateInsurerVehBodyStyleDto } from '../model/dtos/insurer-bank-style.dto';
import { DynamicGrpcValidationService } from '../../../../../libs/grpc/dynamic-grpc-validation.service';

@Injectable()
export class InsurerVehicleBodyStyleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {}

  private async enrichBodyStyleData(bodyStyle: any) {
    const [insurer, mBodyStyle] = await Promise.all([
      this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: bodyStyle.gInsurerId },
        'insurer master',
        { returnData: true }
      ).catch(() => null),
      this.grpcValidator.verify(
        'masters',
        'GetBodyStyle',
        { id: bodyStyle.mBodyStyleId },
        'motor body style',
        { returnData: true }
      ).catch(() => null),
    ]);

    return {
      ...bodyStyle,
      gInsurerName: insurer?.companyName ?? null,
      mBodyStleName: mBodyStyle?.name ?? null,
    };
  }

  async createVehicleBodyStyle(dto: CreateInsurerVehBodyStyleDto) {
    const [insurer, isMBodyStyleExists] = await Promise.all([
      this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: dto.gInsurerId },
        'insurer master',
        { returnData: true }
      ),
      this.grpcValidator.verify(
        'masters',
        'GetBodyStyle',
        { id: dto.mBodyStyleId },
        'motor body style',
        { returnData: true }
      ),
    ]);

    const create = await this.prisma.insurerBodyStyle.create({
      data: {
        gInsurerId: dto.gInsurerId,
        mBodyStyleId: dto.mBodyStyleId,
        code: dto.code,
        name: dto.name,
        iBodyTypeId: dto.iBodyTypeId,
        isActive: dto.isActive ?? true,
        createdBy: 'user001',
      },
    });

    return {
      ...create,
      gInsurerName: insurer.companyName || null,
      mBodyStleName: isMBodyStyleExists.name || null,
    };
  }

  async getVehicleBodyStyle(id: string) {
    const bodyStyle = await this.prisma.insurerBodyStyle.findUnique({
      where: { id, isDeleted: false },
    });
    if (!bodyStyle) {
      throw new NotFoundException(`Vehicle body style with ID ${id} not found`);
    }
    
    return this.enrichBodyStyleData(bodyStyle);
  }

  async updateVehicleBodyStyle(dto: { id: string } & UpdateInsurerVehBodyStyleDto) {
    const existing = await this.prisma.insurerBodyStyle.findUnique({
      where: { id: dto.id, isDeleted: false },
    });
    if (!existing) {
      throw new NotFoundException(`Vehicle body style with ID ${dto.id} not found`);
    }

    if (dto.gInsurerId) {
      await this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: dto.gInsurerId },
        'insurer master',
        { returnData: true }
      );
    }

    if (dto.mBodyStyleId) {
      await this.grpcValidator.verify(
        'masters',
        'GetBodyStyle',
        { id: dto.mBodyStyleId },
        'motor body style',
        { returnData: true }
      );
    }

    const updated = await this.prisma.insurerBodyStyle.update({
      where: { id: dto.id },
      data: {
        gInsurerId: dto.gInsurerId,
        mBodyStyleId: dto.mBodyStyleId,
        code: dto.code,
        name: dto.name,
        iBodyTypeId: dto.iBodyTypeId,
        isActive: dto.isActive,
        updatedBy: 'useroo2',
        updatedAt: new Date(),
      },
    });

    return this.enrichBodyStyleData(updated);
  }

  async listVehicleBodyStyle(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    isActive?: boolean;
    dropdown?: boolean;
    createdBy?: string;
    updatedBy?: string;
    gInsurerId?: string;
    mBodyStyleId?: string;
    iBodyTypeId?: string;
  }) {
    const {
      page,
      limit,
      searchTerm,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      isActive,
      dropdown = false,
      createdBy,
      updatedBy,
      gInsurerId,
      mBodyStyleId,
      iBodyTypeId,
    } = filters;
    const skip = (page - 1) * limit;

    const allowedSortFields = ['name', 'code', 'createdAt', 'updatedAt'];
    const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc';

    const where: any = { isDeleted: false };

    if (createdBy) where.createdBy = createdBy;
    if (updatedBy) where.updatedBy = updatedBy;
    if (gInsurerId) where.gInsurerId = gInsurerId;
    if (mBodyStyleId) where.mBodyStyleId = mBodyStyleId;
    if (iBodyTypeId) where.iBodyTypeId = iBodyTypeId;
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
          gInsurerId: true,
          mBodyStyleId: true,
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

    const enrichedItems = await Promise.all(
      items.map(item => this.enrichBodyStyleData(item))
    );

    return { items: enrichedItems, totalItems };
  }

  async deleteVehicleBodyStyle(ids: string[]) {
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
        deletedBy: 'user001',
      },
    });

    return {};
  }
}