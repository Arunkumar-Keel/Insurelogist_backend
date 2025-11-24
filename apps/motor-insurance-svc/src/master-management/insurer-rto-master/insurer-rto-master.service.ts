import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { CreateInsurerRtoDto, UpdateInsurerRtoDto } from './dto/insurer-rto-master.dto';
import { DynamicGrpcValidationService } from '../../../../../libs/grpc/dynamic-grpc-validation.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';

@Injectable()
export class InsurerRtoMasterService {
        private readonly repo: RepositoryService;
  
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {}

  private async fetchExternalNames(gInsurerId: string, mRtoId: string) {
    const [insurer, rto] = await Promise.all([
      this.grpcValidator.verify('masters', 'GetInsurer', { id: gInsurerId }, 'insurer master', { returnData: true }),
      this.grpcValidator.verify('masters', 'GetRTO', { id: mRtoId }, 'motor rto', { returnData: true }),
    ]);
    return {
      gInsurerName: insurer?.companyName || null,
      gRtoName: rto?.name || null,
    };
  }

  private async fetchInternalNames(iRtoRegionId: string, iRtoZoneId: string, iCityId: string) {
    const [region, zone, city] : any = await Promise.all([
      iRtoRegionId
        ? this.repo.findUnique('insurerKeyValueStore',{ where: { id: iRtoRegionId }, select: { keyName: true } })
        : null,
      iRtoZoneId
        ? this.repo.findUnique('insurerKeyValueStore',{ where: { id: iRtoZoneId }, select: { keyName: true } })
        : null,
      iCityId
        ? this.repo.findUnique('insurerCity',{ where: { id: iCityId }, select: { name: true } })
        : null,
    ]);
    return {
      iRtoRegionName: region?.keyName || null,
      iRtoZoneName: zone?.keyName || null,
      iCityName: city?.name || null,
    };
  }

  private async enrichRto(item: any) {
    const [external, internal] = await Promise.all([
      this.fetchExternalNames(item.gInsurerId, item.mRtoId),
      this.fetchInternalNames(item.iRtoRegionId, item.iRtoZoneId, item.iCityId),
    ]);
    return { ...item, ...external, ...internal };
  }

  async createRto(dto: CreateInsurerRtoDto) {
    try {
      const existing = await this.repo.findFirst('insurerRto',{
        where: { rtoCode: dto.rtoCode, iCityId: dto.iCityId, isDeleted: false },
      });

      if (existing) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `RTO with code "${dto.rtoCode}" already exists in this city`,
        });
      }

      const created = await this.repo.create('insurerRto',{
        data: {
          ...dto,
          isActive: dto.isActive ?? true,
          createdAt: dto.createdAt ?? new Date(),
          updatedAt: dto.updatedAt ?? new Date(),
        },
      });

      return await this.enrichRto(created);
    } catch (err: any) {
      throw new RpcException({
        code: err.code || status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }

  async getRto(id: string) {
    const rto = await this.repo.findUnique('insurerRto',{ where: { id } });
    if (!rto) {
      throw new RpcException({ code: status.NOT_FOUND, message: `RTO with ID ${id} not found` });
    }
    return await this.enrichRto(rto);
  }

  async listRto(filters: any) {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      iCityId,
      iRtoRegionId,
      iRtoZoneId,
      isActive,
      dropdown = false,
    } = filters;

    const skip = (page - 1) * limit;

    const where: any = { isDeleted: false };
    if (isActive !== undefined) where.isActive = isActive;
    if (iCityId) where.iCityId = iCityId;
    if (iRtoRegionId) where.iRtoRegionId = iRtoRegionId;
    if (iRtoZoneId) where.iRtoZoneId = iRtoZoneId;

    if (searchTerm) {
      where.OR = [
        { rtoName: { contains: searchTerm, mode: 'insensitive' } },
        { rtoCode: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    const selectFields = dropdown
      ? { id: true, rtoName: true, rtoCode: true }
      : undefined;

    const [items, totalItems] = await Promise.all([
      this.repo.findAll('insurerRto',{
        skip,
        take: limit,
        where,
        orderBy: { [sortBy]: sortOrder },
        select: selectFields,
      }),
      this.repo.count('insurerRto',{ where }),
    ]);

    const enrichedItems = await Promise.all(items.map((item) => this.enrichRto(item)));

    return {
      items: enrichedItems,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
      currentPage: page,
    };
  }

  async updateRto(id: string, dto: UpdateInsurerRtoDto) {
    const existing = await this.repo.findUnique('insurerRto',{ where: { id } });
    if (!existing)
      throw new RpcException({ code: status.NOT_FOUND, message: `RTO with ID ${id} not found` });

    const updated = await this.repo.update('insurerRto',
     { id },
       { ...dto, updatedAt: new Date() },
    );

    return await this.enrichRto(updated);
  }

  async deleteRtos(ids: string[], deletedBy?: string) {    
    if (!ids?.length)
      throw new RpcException({ code: status.INVALID_ARGUMENT, message: 'No IDs provided for deletion' });

    const result = await this.repo.updateMany('insurerRto',
      { id: { in: ids } },
       { isDeleted: true, deletedBy, deletedAt: new Date() },
    );

    return { count: result.count };
  }
}
