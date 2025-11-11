import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import {
  CreateInsurerDiscountDto,
  UpdateInsurerDiscountDto,
} from './dto/insurer-discount.dto';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { DynamicGrpcValidationService } from '../../../../../libs/grpc/dynamic-grpc-validation.service';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
@Injectable()
export class InsurerDiscountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
     private readonly auditHelper: AuditPublisher,
        @Inject('LOGGER') private readonly logger: Logger,
  ) {}

  async createInsurerDiscount(payload: { meta?: any } & CreateInsurerDiscountDto) {
    const { meta, ...dto } = payload;
    try {
      const insurer = await this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: dto.gInsurerId },
        'insurer master',
        { returnData: true },
      );

      const discount = await this.grpcValidator.verify(
        'masters',
        'GetGeneralDiscount',
        { id: dto.gDiscountId },
        'general discount',
        { returnData: true },
      );

      await this.grpcValidator.verify(
        'masters',
        'GetKeyValueStore',
        { id: dto.gProductId },
        ' general product',
        { returnData: true },
      );

      await this.grpcValidator.verify(
        'masters',
        'GetKeyValueStore',
        { id: dto.gPolicyTypeId },
        'general policy type',
        { returnData: true },
      );

      const result = await this.prisma.$transaction(async (tx) => {
        const create = await tx.insurerDiscount.create({
          data: {
            name: dto.name,
            code: dto.code,
            gInsurerId: dto.gInsurerId,
            gDiscountId: dto.gDiscountId,
            isActive: dto.isActive ?? true,
            createdBy: dto.createdBy,
          },
        });

        await tx.insurerDiscountMap.create({
          data: {
            gProductId: dto.gProductId,
            gPolicyTypeId: dto.gPolicyTypeId,
            iDiscountId: create.id,
            isActive: true,
            createdBy: dto.createdBy,
          },
        });
  this.logger.info(
        { action: 'CREATE_DISCOUNT_SUCCESS', discountId: discount.id },
        'Discount created successfully'
      );

      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
        entityId: discount.id,
        actionDesc: 'CREATE',
        sourceService: 'master-service',
        severity: 'INFO',
        fullAfterData: create,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

        return create;
      });

      return {
        ...result,
        gInsurerName: insurer?.companyName || null,
        gDiscountName: discount?.name || null,
      };
    } catch (error: any) {
       this.logger.error(
        { action: 'CREATE_DISCOUNT_ERROR', error: error.message, stack: error.stack },
        'Error occurred while creating discount'
      );

      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
        actionDesc: 'CREATE',
        sourceService: 'master-service',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      if (error.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: 'Duplicate discount name, code, or mapping already exists',
        });
      }
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Failed to create insurer discount',
      });
    }
  }

  async getInsurerDiscount(id: string, meta?: any) {
        try {

    const discount = await this.prisma.insurerDiscount.findFirst({
      where: { id, isDeleted: false },
    });

    if (!discount) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Discount with ID ${id} not found`,
      });
    }
this.logger.info({ action: 'GET_DISCOUNT_SUCCESS', discountId: id });

      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
        entityId: discount.id,
        actionDesc: 'CREATE',
        sourceService: 'master-service',
        severity: 'INFO',
        fullAfterData: discount,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

    return this.enrichWithNames(discount);
  }catch(error){
     this.logger.error({
        action: 'GET_GENERAL_DISCOUNT_FAILED',
        id,
        meta,
        error: error.message,
      });
      await this.auditHelper.log({
        // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
        actionDesc: 'VIEW',
        sourceService: 'master-service',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      throw error;
  }
  }

  async listInsurerDiscounts(
    page: number,
    limit: number,
    filters: Record<string, any> = {},
    sortBy = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
    dropdown = false,
  ) {
    const parsedPage = Math.max(page || 1, 1);
    const parsedLimit = Math.max(limit || 10, 1);

    const { where, orderBy, take, skip, select } = buildQueryOptions({
      entityName: 'insurerdiscount',
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      page: parsedPage,
      limit: dropdown ? 50 : parsedLimit,
      dropdown,
    });

    const finalWhere = {
      ...where,
      isDeleted: false,
    };

    const queryOptions: any = {
      where: finalWhere,
      orderBy,
      skip,
      take,
    };

    if (dropdown) queryOptions.select = select;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.insurerDiscount.findMany(queryOptions),
      this.prisma.insurerDiscount.count({ where: finalWhere }),
    ]);

    const enrichedItems = dropdown
      ? items
      : await Promise.all(items.map((item) => this.enrichWithNames(item)));

    return {
      items: enrichedItems,
      total,
      currentPage: dropdown ? 0 : parsedPage,
      totalPages: dropdown ? 0 : Math.ceil(total / parsedLimit),
    };
  }

  async updateInsurerDiscount(id: string, dto: UpdateInsurerDiscountDto,meta?:any) {
    
    const existing = await this.prisma.insurerDiscount.findFirst({
      where: { id, isDeleted: false },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Discount with ID ${id} not found`,
      });
    }

    if (dto.gInsurerId) {
      await this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: dto.gInsurerId },
        'insurer master',
        { returnData: true },
      );
    }

    if (dto.gDiscountId) {
      await this.grpcValidator.verify(
        'masters',
        'GetGeneralDiscount',
        { id: dto.gDiscountId },
        'general discount',
        { returnData: true },
      );
    }

    if (dto.gProductId) {
      await this.grpcValidator.verify(
        'masters',
        'GetKeyValueStore',
        { id: dto.gProductId },
        'product',
        { returnData: true },
      );
    }

    if (dto.gPolicyTypeId) {
      await this.grpcValidator.verify(
        'masters',
        'GetKeyValueStore',
        { id: dto.gPolicyTypeId },
        'policy type',
        { returnData: true },
      );
    }

    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.insurerDiscount.findFirst({
        where: { name: dto.name, isDeleted: false, NOT: { id } },
      });
      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Discount name "${dto.name}" already exists`,
        });
      }
    }

    try {
      const result = await this.prisma.$transaction(async (tx) => {
        // Update insurer discount
        const updated = await tx.insurerDiscount.update({
          where: { id },
          data: {
            name: dto.name ?? existing.name,
            code: dto.code ?? existing.code,
            gInsurerId: dto.gInsurerId ?? existing.gInsurerId,
            gDiscountId: dto.gDiscountId ?? existing.gDiscountId,
            isActive: dto.isActive ?? existing.isActive,
            updatedBy: dto.updatedBy,
            updatedAt: new Date(),
          },
        });

        // Update discount mapping if product or policy type changed
        if (dto.gProductId || dto.gPolicyTypeId) {
          // Get existing mapping
          const existingMap = await tx.insurerDiscountMap.findFirst({
            where: {
              iDiscountId: id,
              isDeleted: false,
            },
          });

          if (existingMap) {
            // Update existing mapping
            await tx.insurerDiscountMap.update({
              where: { id: existingMap.id },
              data: {
                gProductId: dto.gProductId ?? existingMap.gProductId,
                gPolicyTypeId: dto.gPolicyTypeId ?? existingMap.gPolicyTypeId,
                updatedBy: dto.updatedBy,
                updatedAt: new Date(),
              },
            });
          } else if (dto.gProductId && dto.gPolicyTypeId) {
            // Create new mapping if both are provided
            await tx.insurerDiscountMap.create({
              data: {
                gProductId: dto.gProductId,
                gPolicyTypeId: dto.gPolicyTypeId,
                iDiscountId: id,
                isActive: true,
                createdBy: dto.updatedBy,
              },
            });
          }
        }
 await this.auditHelper.log({
      // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
      entityId: id,
      actionDesc: 'UPDATE',
      sourceService: 'master-service',
      severity: 'INFO',
      fullBeforeData: existing,
      fullAfterData: updated,
      requestId: meta?.requestId,
      correlationId: meta?.correlationId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
        return updated;
      });

      return this.enrichWithNames(result);
    } catch (error: any) {
      this.logger.error(
      { action: 'UPDATE_DISCOUNT_ERROR', id, error: error.message, stack: error.stack },
      'Error occurred while updating discount'
    );

    await this.auditHelper.log({
      // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
      entityId: id,
      actionDesc: 'UPDATE',
      sourceService: 'master-service',
      severity: 'ERROR',
      metadata: { error: error.message, stack: error.stack },
      requestId: meta?.requestId,
      correlationId: meta?.correlationId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      if (error.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: 'Duplicate discount mapping already exists for the given product and policy type',
        });
      }
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Failed to update insurer discount',
      });
    }
  }

  async deleteInsurerDiscount(ids: string[] | string, deletedBy?: string,meta?: any) {
        try{

    const idArray = Array.isArray(ids) ? ids : [ids];

    const existing = await this.prisma.insurerDiscount.findMany({
      where: { id: { in: idArray }, isDeleted: false },
    });

    const foundIds = existing.map((e) => e.id);
    const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Discounts not found: ${notFoundIds.join(', ')}`,
      });
    }

    await this.prisma.$transaction(async (tx) => {
      // Soft delete insurer discounts
      await tx.insurerDiscount.updateMany({
        where: { id: { in: foundIds } },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy,
        },
      });

      // Soft delete related discount mappings
      await tx.insurerDiscountMap.updateMany({
        where: {
          iDiscountId: { in: foundIds },
          isDeleted: false,
        },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy,
        },
      });
    });
 this.logger.info(
      { action: 'DELETE_DISCOUNT_SUCCESS', deletedCount: foundIds.length, ids: foundIds },
      'Discount(s) deleted successfully'
    );

    await this.auditHelper.log({
      // entityTypeId: await this.entityTypeService.getEntityTypeId('generalDiscount'),
      entityId: foundIds.join(','),
      actionDesc: 'DELETE',
      sourceService: 'master-service',
      severity: 'INFO',
      metadata: { deletedIds: foundIds },
      requestId: meta?.requestId,
      correlationId: meta?.correlationId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
    return { message: 'Deleted successfully', deletedCount: foundIds.length };
  }catch(error){
    this.logger.error(
        { action: 'DELETE_COVERAGE_ERROR', error: error.message, stack: error.stack },
        'Error occurred while deleting coverages'
      );

      await this.auditHelper.log({
        actionDesc: 'DELETE',
        sourceService: 'master-service',
        severity: 'ERROR',
        metadata: { error: error.message},
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
   throw error;
  }
  }

  private async enrichWithNames(discount: any) {
    try {
      const [insurer, generalDiscount] = await Promise.all([
        this.grpcValidator
          .verify(
            'masters',
            'GetInsurer',
            { id: discount.gInsurerId },
            'insurer master',
            { returnData: true },
          )
          .catch(() => null),
        this.grpcValidator
          .verify(
            'masters',
            'GetGeneralDiscount',
            { id: discount.gDiscountId },
            'general discount',
            { returnData: true },
          )
          .catch(() => null),
      ]);

      return {
        ...discount,
        gInsurerName: insurer?.companyName || null,
        gDiscountName: generalDiscount?.name || null,
      };
    } catch (error) {
      return {
        ...discount,
        gInsurerName: null,
        gDiscountName: null,
      };
    }
  }
}