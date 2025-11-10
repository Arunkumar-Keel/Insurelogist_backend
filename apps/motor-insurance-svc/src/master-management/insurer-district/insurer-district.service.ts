import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerDistrictDto, UpdateInsurerDistrictDto } from './dto/insurer-district.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { DynamicGrpcValidationService } from '../../../../../libs/grpc/dynamic-grpc-validation.service';
import type { Logger } from 'pino';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';

@Injectable()
export class InsurerDistrictService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
      private readonly auditHelper: AuditPublisher,
        @Inject('LOGGER') private readonly logger: Logger,
  ) {}

  /**
   * Helper method to enrich district data with gRPC names
   */
  private async enrichDistrictWithNames(district: any) {
    try {
      const [insurer, generalDistrict] = await Promise.all([
        this.grpcValidator.verify(
          'masters',
          'GetInsurer',
          { id: district.gInsurerId },
          'insurer master',
          { returnData: true }
        ).catch(() => null),
        this.grpcValidator.verify(
          'masters',
          'GetGeneralDistrict',
          { id: district.gDistrictId },
          'general district',
          { returnData: true }
        ).catch(() => null),
      ]);

      return {
        ...district,
        gInsurerName: insurer?.name || insurer?.insurerName || null,
        gDistrictName: generalDistrict?.name || generalDistrict?.districtName || null,
      };
    } catch (error) {
      console.error('Error enriching district data:', error);
      return {
        ...district,
        gInsurerName: null,
        gDistrictName: null,
      };
    }
  }

  async createDistrict(payload: { meta?: any } & CreateInsurerDistrictDto) {
        const { meta, ...dto } = payload;
            try {

      const insurer = await this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: dto.gInsurerId },
        'insurer master',
        { returnData: true }
      );
      console.log('insurerrr', insurer);

      const district = await this.grpcValidator.verify(
        'masters',
        'GetGeneralDistrict',
        { id: dto.gDistrictId },
        'general district',
        { returnData: true }
      );
      console.log('district', district);

      const isInsurerStateExists = await this.prisma.insurerState.findFirst({
        where :{
          id : dto.iStateId
        }
      })
       if (!isInsurerStateExists) {
         this.logger.warn({
          action: 'CREATE_DISTRICT_DUPLICATE',
          name: dto.name,
          stateId: dto.iStateId,
        });
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `insurer state do not exists`,
        });
      }

      const existingDistrict = await this.prisma.insurerDistrict.findFirst({
        where: {
          iStateId: dto.iStateId,
          isDeleted: false,
          name: dto.name,
        },
      });

      if (existingDistrict) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `District "${dto.name}" already exists in this state`,
        });
      }

      const createdDistrict = await this.prisma.insurerDistrict.create({
        data: {
          gInsurerId: dto.gInsurerId,
          gDistrictId: dto.gDistrictId,
          code: dto.code,
          name: dto.name,
          iStateId: dto.iStateId,
          isActive: dto.isActive ?? true,
          isDeleted: dto.isDeleted ?? false,
          createdBy: dto.createdBy || null,
        },
      });      
 this.logger.info({ action: 'CREATE_INSURER_DISTRICT_SUCCESS', id: createdDistrict.id }, 'District created');

      await this.auditHelper.log({
        entityId: createdDistrict.id,
        actionDesc: 'CREATE',
        sourceService: 'insurer-service',
        severity: 'INFO',
        fullBeforeData: null,
        fullAfterData: createdDistrict,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));

      return {
        ...createdDistrict,
        gInsurerName: insurer?.name || insurer?.insurerName || null,
        gDistrictName: district?.name || district?.districtName || null,
      };
    } catch (err: any) {
       await this.auditHelper.log({
        actionDesc: 'CREATE',
        sourceService: 'insurer-service',
        severity: 'ERROR',
         requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        metadata: { error: err.message, stack: err.stack },
      }).catch(err => console.error('Audit log failed', err));

      if (err instanceof RpcException) throw err;
      this.logger.error({ action: 'CREATE_DISTRICT_ERROR', error: err.message, stack: err.stack });

     
      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }

  async getDistrict(id: string, meta?: any) {
    try{
    const district = await this.prisma.insurerDistrict.findUnique({
      where: { id },
    });
    
    if (!district) {
        this.logger.warn({ action: 'GET_INSURER_DISTRICT_NOT_FOUND', id }, 'Insurer District not found');

      throw new NotFoundException(`Insurer District with ID ${id} not found`);
    }
this.logger.info(
        { action: 'GET_INSURER_DISTRICT_SUCCESS', id, districtName: district.name },
        'Insurer District details fetched successfully'
      );

      await this.auditHelper.log({
        entityId: id,
        actionDesc: 'VIEW',
        sourceService: 'insurer-service',
        severity: 'INFO',
        fullBeforeData: null,
        fullAfterData: district,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

    // Enrich with gRPC names
    return await this.enrichDistrictWithNames(district);
  }catch (error) {
      this.logger.error(
        { action: 'GET_DISTRICT_ERROR', id, error: error.message, stack: error.stack },
        'Error while fetching district'
      );

      await this.auditHelper.log({
        actionDesc: 'VIEW',
        sourceService: 'insurer-service',
        severity: 'ERROR',
        fullBeforeData: null,
        fullAfterData: null,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }
  }

  async listDistricts(
    page = 1,
    limit = 10,
    iStateId?: string,
    gInsurerId?: string,
    filters: Record<string, any> = {},
    sortBy = 'name',
    sortOrder: 'asc' | 'desc' = 'asc',
    searchTerm?: string,
    dropdown = false
  ) {
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);

    const allFilters = { ...filters, iStateId, gInsurerId };

    const { where, orderBy, take, skip, select } = buildQueryOptions({
      entityName: 'insurerDistrict',
      filters: allFilters,
      sortBy,
      sortOrder,
      searchTerm,
      page: parsedPage,
      limit: parsedLimit,
      dropdown,
    });

    const [items, total] = await this.prisma.$transaction([
      this.prisma.insurerDistrict.findMany({
        where,
        orderBy,
        take,
        skip,
        select: dropdown ? select : undefined,
      }),
      this.prisma.insurerDistrict.count({ where }),
    ]);

    // Enrich all items with gRPC names
    const enrichedItems = await Promise.all(
      items.map(item => this.enrichDistrictWithNames(item))
    );

    return {
      items: enrichedItems,
      total,
      currentPage: parsedPage,
      totalPages: Math.ceil(total / parsedLimit),
      limit: parsedLimit,
    };
  }

  async updateDistrict(id: string, dto: UpdateInsurerDistrictDto,meta?:any) {
    try {
      const existing = await this.prisma.insurerDistrict.findUnique({ where: { id } });
      if (!existing) {
        this.logger.warn({ action: 'UPDATE_DISTRICT_NOT_FOUND', id });
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `District with ID ${id} not found`,
        });
      }

      if (dto.gInsurerId) {

        await this.grpcValidator.verify(
          'masters',
          'GetInsurer',
          { id: dto.gInsurerId },
          'insurer master',
        );
      }

      if (dto.gDistrictId) {
        await this.grpcValidator.verify(
          'masters',
          'GetGeneralDistrict',
          { id: dto.gDistrictId },
          'general district',
        );
      }

        const isInsurerStateExists = await this.prisma.insurerState.findFirst({
        where :{
          id : dto.iStateId
        }
      })
       if (!isInsurerStateExists) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `insurer state do not exists`,
        });
      }

      const updatedDistrict = await this.prisma.insurerDistrict.update({
        where: { id },
        data: {
          ...(dto.gInsurerId && { gInsurerId: dto.gInsurerId }),
          ...(dto.gDistrictId && { gDistrictId: dto.gDistrictId }),
          ...(dto.code && { code: dto.code }),
          ...(dto.name && { name: dto.name }),
          ...(dto.iStateId && { iStateId: dto.iStateId }),
          ...(dto.isActive !== undefined && { isActive: dto.isActive }),
          ...(dto.isDeleted !== undefined && { isDeleted: dto.isDeleted }),
          ...(dto.updatedBy && { updatedBy: dto.updatedBy }),
        },
      });
 this.logger.info({ action: 'UPDATE_DISTRICT_SUCCESS', id }, 'District updated successfully');

      await this.auditHelper.log({
        entityTypeId: 'generalDistrict',
        entityId: updatedDistrict.id,
        actionDesc: 'UPDATE',
        sourceService: 'insurer-service',
        severity: 'INFO',
        fullBeforeData: existing,
        fullAfterData: updatedDistrict,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));
      return await this.enrichDistrictWithNames(updatedDistrict);
    } catch (err: any) {
       await this.auditHelper.log({
        entityTypeId: 'generalDistrict',
        entityId: id,
        actionDesc: 'UPDATE',
        sourceService: 'insurer-service',
        severity: 'ERROR',
        metadata: { error: err.message, stack: err.stack },
      }).catch(err => console.error('Audit log failed', err));

      if (err instanceof RpcException) throw err;
      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }

  async deleteDistrict(ids: string[] | string,meta?:any) {
        try {
    const idArray = Array.isArray(ids) ? ids : [ids];
    const validIds = idArray.filter((id) => id && id.trim() !== '');

    if (!validIds.length) {
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: 'No valid IDs provided for deletion',
      });
    }

    const existing = await this.prisma.insurerDistrict.findMany({
      where: { id: { in: validIds }, isDeleted: false },
    });

    if (!existing.length) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: 'No valid districts found or already deleted',
      });
    }

    await this.prisma.insurerDistrict.updateMany({
      where: { id: { in: validIds } },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });
 this.logger.info({ action: 'DELETE_DISTRICT_SUCCESS', deletedIds: validIds });
    
          this.auditHelper.log({
            entityId: validIds.join(','),
            actionDesc: 'DELETE',
            sourceService: 'insurer-service',
            severity: 'INFO',
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          }).catch(err => console.error('Audit log failed', err));
        
    return {
      deletedCount: existing.length,
      deletedIds: validIds,
    };

  }
  catch (error) {
      this.logger.error({ action: 'DELETE_DISTRICT_ERROR', error: error.message, stack: error.stack });

      await this.auditHelper.log({
        actionDesc: 'DELETE',
        sourceService: 'insurer-service',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }
  }

}