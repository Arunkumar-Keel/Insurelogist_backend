
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CreateInsurerDto,
  UpdateInsurerDto,
} from '../../motor-master/dtos/insurer-master.dto';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { ResponseFactory } from '@app/shared';
import { GeneralInsurer } from './interface/general-insurer.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class GeneralInsurerService {
  constructor(
    private readonly repo: RepositoryService,
    private readonly configService: ConfigService,
    private readonly auditHelper: AuditPublisher,
    private readonly configService: ConfigService,

    @Inject('LOGGER') private readonly logger: Logger,
  ) { }

  private insurerResponse(item: any) {
    const logo = item?.logo;
    let logoUrl = '';

    if (logo) {
      if (/^https?:\/\//i.test(logo)) {
        logoUrl = logo;
      } else {
        const cdnUrl = this.configService
          .get<string>('AWS_CLOUDFRONT_URL')
          ?.replace(/\/+$/, '');

        const bucket = this.configService.get<string>('AWS_S3_BUCKET');
        const region = this.configService.get<string>(
          'AWS_REGION',
          'us-east-1',
        );

        const baseUrl =
          cdnUrl ||
          (bucket
            ? `https://${bucket}.s3.${region}.amazonaws.com`
            : '');

        const cleanLogo = logo.replace(/^\/+/, '');

        logoUrl = baseUrl
          ? `${baseUrl}/${cleanLogo}`
          : `/${cleanLogo}`;
      }
    }

  private insurerResponse(item: any) {
    const logo = item?.logo;
    let logoUrl = '';

    if (logo) {
      if (/^https?:\/\//i.test(logo)) {
        logoUrl = logo;
      } else {
        const cdnUrl = this.configService
          .get<string>('AWS_CLOUDFRONT_URL')
          ?.replace(/\/+$/, '');

        const bucket = this.configService.get<string>('AWS_S3_BUCKET');
        const region = this.configService.get<string>(
          'AWS_REGION',
          'us-east-1',
        );

        const baseUrl =
          cdnUrl ||
          (bucket
            ? `https://${bucket}.s3.${region}.amazonaws.com`
            : '');

        const cleanLogo = logo.replace(/^\/+/, '');

        logoUrl = baseUrl
          ? `${baseUrl}/${cleanLogo}`
          : `/${cleanLogo}`;
      }
    }

    return {
      id: item?.id,
      companyName: item?.companyName,
      companyCode: item?.companyCode,
      companyType: item?.companyType,
      websiteUrl: item?.websiteUrl,
      isMotor: item?.isMotor,
      isHealth: item?.isHealth,
      sortOrder: item?.sortOrder,
      isActive: item?.isActive,
      createdBy: item?.createdBy,
      updatedBy: item?.updatedBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      logo: logoUrl,
      logo: logoUrl,
    };
  }


  private transformListToResponse(items: any[]): any[] {
    return items.map((item) => this.insurerResponse(item));
  }

  async createInsurerMaster(payload: { meta?: any } & CreateInsurerDto) {
    const { meta, ...dto } = payload;

    try {
      const existing = await this.repo.findFirst('generalInsurer', {
        companyName: dto.companyName,
        isDeleted: false,
      });

      if (existing) {
        this.logger.warn(
          {
            action: 'CREATE_INSURER_DUPLICATE',
            companyName: dto.companyName,
          },
          `Insurer with name "${dto.companyName}" already exists`,
        );

        return ResponseFactory.conflict(
          `Insurer with name "${dto.companyName}" already exists`,
        );
      }

      const newInsurer = await this.repo.create<
        GeneralInsurer,
        Partial<GeneralInsurer>
      >('generalInsurer', {
        companyName: dto.companyName,
        companyCode: dto.companyCode,
        companyType: dto.companyType,
        logo: dto.logo,
        websiteUrl: dto.websiteUrl,
        isHealth: dto.isHealth,
        isMotor: dto.isMotor,
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true,
        isDeleted: dto.deleted ?? false,
        createdBy: meta?.createdBy,
        createdAt: new Date(),
      });

      this.logger.info(
        {
          action: 'CREATE_INSURER_SUCCESS',
          insurerId: newInsurer.id,
        },
        'New insurer created successfully',
      );

      await this.auditHelper
        .log({
          entityTypeId: 'generalInsurer',
          entityId: newInsurer.id,
          actionDesc: 'CREATE',
          sourceService: 'master-management-svc',
          severity: 'INFO',
          deltaData: newInsurer,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error('Audit log failed', err));

      return this.insurerResponse(newInsurer);
    } catch (error) {
      this.logger.error(
        { action: 'CREATE_INSURER_ERROR', error: error.message },
        'Failed to create insurer',
      );

      await this.auditHelper
        .log({
          entityTypeId: 'generalInsurer',
          actionDesc: 'CREATE',
          sourceService: 'master-management-svc',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error('Audit log failed', err));

      throw error;
    }
  }

  async getInsurerMaster(id: string, meta?: any) {
    try {
      const insurer = (await this.repo.findActiveById(
        'generalInsurer',
        id,
      )) as any;

      if (!insurer) {
        this.logger.warn(
          { action: 'GET_INSURER_NOT_FOUND', insurerId: id },
          `Insurer with ID ${id} not found`,
        );

        return ResponseFactory.notFound(
          `Insurer master with ID ${id} not found`,
        );
      }

      this.logger.info(
        { action: 'GET_INSURER_SUCCESS', insurerId: id },
        'Insurer fetched successfully',
      );

      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: 'generalInsurer',
            entityId: insurer.id,
            actionDesc: 'VIEW',
            sourceService: 'master-management-svc',
            severity: 'INFO',
            deltaData: insurer,
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
            performedByName: meta?.username,
            performedBy: meta?.createdBy,
            eventCategory: 'DOMAIN',
          })
          .catch((err) => console.error('Audit log failed', err));
      }

      return this.insurerResponse(insurer);
    } catch (error) {
      this.logger.error(
        {
          action: 'GET_INSURER_ERROR',
          insurerId: id,
          error: error.message,
        },
        'Failed to fetch insurer',
      );

      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: 'generalInsurer',
            actionDesc: 'VIEW',
            sourceService: 'master-management-svc',
            severity: 'ERROR',
            metadata: { error: error.message, stack: error.stack },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
            performedByName: meta?.username,
            performedBy: meta?.createdBy,
            eventCategory: 'DOMAIN',
          })
          .catch((err) => console.error('Audit log failed', err));
      }

      throw error;
    }
  }

  async updateInsurerMaster(
    id: string,
    dto: UpdateInsurerDto,
    meta?: any,
  ) {
    try {
      const existing = await this.repo.findFirst<GeneralInsurer>(
        'generalInsurer',
        {
          id,
          isDeleted: false,
        },
      );

      if (!existing) {
        this.logger.warn(
          { action: 'UPDATE_INSURER_NOT_FOUND', insurerId: id },
          `Insurer with ID ${id} not found`,
        );

        return ResponseFactory.notFound(
          `Insurer with ID ${id} not found`,
        );
      }

      const updated = await this.repo.update<
        GeneralInsurer,
        Partial<GeneralInsurer>
      >(
        'generalInsurer',
        { id },
        {
          companyName: dto.companyName ?? existing.companyName,
          companyCode: dto.companyCode ?? existing.companyCode,
          companyType: dto.companyType ?? existing.companyType,
          logo: dto.logo ?? existing.logo,
          websiteUrl: dto.websiteUrl ?? existing.websiteUrl,
          isHealth: dto.isHealth ?? existing.isHealth,
          isMotor: dto.isMotor ?? existing.isMotor,
          sortOrder: dto.sortOrder ?? existing.sortOrder,
          isActive: dto.isActive ?? existing.isActive,
          isDeleted: dto.deleted ?? existing.isDeleted,
          updatedBy: meta?.updatedBy,
          updatedAt: new Date(),
        },
      );

      this.logger.info(
        {
          action: 'UPDATE_INSURER_SUCCESS',
          insurerId: updated.id,
        },
        'Insurer updated successfully',
      );

      await this.auditHelper
        .log({
          entityTypeId: 'generalInsurer',
          entityId: id,
          actionDesc: 'UPDATE',
          sourceService: 'master-management-svc',
          severity: 'INFO',
          fullBeforeData: existing,
          fullAfterData: updated,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error('Audit log failed', err));

      return this.insurerResponse(updated);
    } catch (error) {
      this.logger.error(
        {
          action: 'UPDATE_INSURER_ERROR',
          error: error.message,
        },
        'Failed to update insurer',
      );

      await this.auditHelper
        .log({
          entityTypeId: 'generalInsurer',
          entityId: id,
          actionDesc: 'UPDATE',
          sourceService: 'master-management-svc',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error('Audit log failed', err));

      throw error;
    }
  }

  async listInsurerMaster(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    isHealth?: boolean;
    isMotor?: boolean;
    sortOrder?: 'asc' | 'desc';
    isActive?: boolean;
    isDeleted: boolean;
    iplIntegrated?: boolean;
    dropdown?: boolean;
  }) {
    try {
      const {
        page,
        limit,
        searchTerm,
        sortBy = 'createdAt',
        sortOrder = 'desc',
        isHealth,
        isMotor,
        isActive,
        isDeleted = false,
        dropdown = false,
      } = filters;

      const enforcedFilters = {
        isDeleted,
        ...(isActive !== undefined && { isActive }),
        ...(isHealth !== undefined && {
          isHealth: isHealth === true || (isHealth as any) === 'true',
        }),
        ...(isMotor !== undefined && {
          isMotor: isMotor === true || (isMotor as any) === 'true',
        }),
      };

      const { where, orderBy, take, skip, select } = buildQueryOptions({
        entityName: 'generalInsurer',
        filters: enforcedFilters,
        sortBy,
        sortOrder,
        searchTerm,
        page,
        limit,
        dropdown,
        deletedField: 'isDeleted',
      });

      let items: GeneralInsurer[] = [];
      let total = 0;

      if (dropdown && select) {
        items = await this.repo.findAll<GeneralInsurer>('generalInsurer', {
          where,
          select,
          orderBy,
        });
        total = items.length;
      } else {
        items = await this.repo.findAll<GeneralInsurer>('generalInsurer', {
          where,
          orderBy,
          take,
          skip,
        });
        total = await this.repo.count('generalInsurer', where);
      }

      return {
        items: this.transformListToResponse(items),
        items: this.transformListToResponse(items),
        totalItems: total,
        currentPage: dropdown ? 0 : page,
        totalPages: dropdown ? 0 : Math.ceil(total / limit),
      };
    } catch (error) {
      this.logger.error(
        {
          action: 'LIST_INSURER_ERROR',
          error: error.message,
          stack: error.stack,
          filters,
        },
        'Error occurred while listing insurer master',
      );

      throw error;
    }
  }

  async deleteInsurerMaster(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids.split(',').map((id) => id.trim()).filter(Boolean);

      const existing = await this.repo.findAll<GeneralInsurer>(
        'generalInsurer',
        {
          where: { id: { in: idArray }, isDeleted: false },
        },
      );

      const foundIds = existing.map((insurer) => insurer.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: 'DELETE_INSURER_NOT_FOUND', ids: notFoundIds },
          'Insurer(s) not found or already deleted',
        );

        return ResponseFactory.notFound(
          `Insurer(s) with ID(s) ${notFoundIds.join(', ')} not found or already deleted`,
        );
      }

      await Promise.all(
        foundIds.map((id) =>
          this.repo.update<GeneralInsurer, Partial<GeneralInsurer>>(
            'generalInsurer',
            { id },
            {
              isDeleted: true,
              deletedAt: new Date(),
              deletedBy: meta?.createdBy,
            },
          ),
        ),
      );

      this.logger.info(
        {
          action: 'DELETE_INSURER_SUCCESS',
          ids: foundIds,
        },
        'Insurer(s) marked as deleted successfully',
      );

      await this.auditHelper
        .log({
          entityTypeId: 'generalInsurer',
          entityId: foundIds.join(','),
          actionDesc: 'DELETE',
          sourceService: 'master-management-svc',
          severity: 'INFO',
          metadata: { deletedIds: foundIds },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error('Audit log failed', err));
    } catch (error) {
      this.logger.error(
        {
          action: 'DELETE_INSURER_ERROR',
          error: error.message,
          stack: error.stack,
        },
        'Error occurred while deleting insurer',
      );

      await this.auditHelper
        .log({
          entityTypeId: 'generalInsurer',
          actionDesc: 'DELETE',
          sourceService: 'master-management-svc',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error('Audit log failed', err));

      throw error;
    }
  }
}

