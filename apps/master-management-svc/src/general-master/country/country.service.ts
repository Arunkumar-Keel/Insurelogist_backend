import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralCountryDto, UpdateGeneralCountryDto } from './dto/country.dto';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { GeneralCountry } from './interface/country.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import { FileUploadService } from '@app/shared/uploads/file-upload/file-upload.service';
import { ResponseFactory } from '@app/shared';
import type { Logger } from 'pino';

@Injectable()
export class CountryService {

  constructor(
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
    private readonly fileUploadService: FileUploadService,
    @Inject('LOGGER') private readonly logger: Logger,

  ) { }

  private mapcountry(item: any) {
    return {
      id: item?.id,
      name: item?.name,
      code: item?.code,
      displayName: item?.displayName,
      logo: item?.logo,
      isActive: item.isActive,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      createdBy:item?.createdBy,
      updatedBy:item?.updatedBy,
    }

  }

  async createGeneralCountry(dto: CreateGeneralCountryDto, meta?: any) {
    try {
      const existingCountry = await this.repo.findFirst<GeneralCountry>('generalCountry', {
        name: dto.name,
        code: dto.code,
        isDeleted: false
      });

      if (existingCountry) {
        this.logger.warn(
          {
            action: 'CREATE_COUNTRY_DUPLICATE',
            name: dto.name,
            code: dto.code,
          },
          'Country already exists'
        );
        return ResponseFactory.conflict(ResponseMessages.GENERAL_COUNTRY.ALREADY_EXISTS)
      }

      const displayName = dto.code ? `${dto.name} (${dto.code})` : dto.name;

      const newCountry = await this.repo.create<GeneralCountry, Partial<GeneralCountry>>(
        'generalCountry',
        {
          name: dto.name,
          code: dto.code ?? '',
          displayName,
          logo: dto.logo,
          isActive: dto.isActive ?? true,
        }
      );
      this.logger.info(
        {
          action: 'CREATE_COUNTRY_SUCCESS',
          countryId: newCountry.id,
          name: newCountry.name,
        },
        'Country created successfully'
      );
      await this.auditHelper.log({
        entityTypeId: 'generalCountry',
        entityId: newCountry.id,
        actionDesc: 'CREATE',
        performedByName: meta?.username,
        correlationId: meta?.correlationId,
        severity: "INFO",
        eventCategory: 'DOMAIN',
        performedBy: meta?.createdBy,
        deltaData: newCountry,
        sourceService: 'master-management-svc',
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        requestId: meta?.requestId,

      });
      const mappedCountry = this.mapcountry(newCountry);

      return mappedCountry;
    } catch (error) {
      await this.auditHelper.log({
        entityTypeId: 'generalCountry',
        actionDesc: 'CREATE',
        sourceService: 'master-management-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        performedBy: meta?.createdBy,
        performedByName: meta?.username,
        eventCategory: 'DOMAIN',
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      throw error;
    }
  }

  async getCountry(id: string, meta?: any) {
    try {
      const country = await this.repo.findActiveById<GeneralCountry>('generalCountry',
        id,

      );
      if (!country) {
        this.logger.warn(
          { action: 'GET_COUNTRY_NOT_FOUND', countryId: id },
          'Country not found'
        );
        return ResponseFactory.notFound(ResponseMessages.GENERAL_COUNTRY.NOT_FOUND)
      }
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'generalCountry',
          entityId: id,
          actionDesc: 'VIEW',
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          sourceService: 'master-management-svc',
          severity: 'INFO',
          deltaData: country,
          eventCategory: 'DOMAIN',
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        }).catch(err => console.error('Audit log failed', err));
      }
            const mappedCountry = this.mapcountry(country);

      return mappedCountry;
    }
    catch (error) {
      this.logger.error(
        {
          action: 'GET_COUNTRY_ERROR',
          countryId: id,
          error: error.message,
          stack: error.stack,
        },
        'Error occurred while fetching country'
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'generalCountry',
          entityId: id,
          actionDesc: 'VIEW',
          performedBy: meta?.createdBy,
          performedByName: meta?.username,
          sourceService: 'master-management-svc',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          eventCategory: 'DOMAIN',
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        }).catch(err => console.error('Audit log failed', err));
      }
      throw error;
    }
  }

  async listCountry(
    page: number,
    limit: number,
    filters: Record<string, any> = {},
    sortBy: string = "createdAt",
    sortOrder: "asc" | "desc" = "desc",
    searchTerm?: string,
    dropdown: boolean = false
  ) {
    try {
      const queryOptions = buildQueryOptions({
        entityName: "country",
        filters,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: "isDeleted",
      });

      const { dropdown: _unused, ...repoQuery } = queryOptions;

      const selectFields = repoQuery.select && Object.keys(repoQuery.select).length > 0
        ? repoQuery.select
        : { id: true, name: true, code: true, displayName: true, logo: true, isActive: true, createdAt: true, updatedAt: true };

      const [items, total] = await this.repo.runInTransaction(async () => [
        await this.repo.findAll<GeneralCountry>("generalCountry", {
          where: repoQuery.where,
          skip: repoQuery.skip,
          take: repoQuery.take,
          orderBy: repoQuery.orderBy,
          select: selectFields,
        }),
        await this.repo.count<GeneralCountry>("generalCountry", repoQuery.where),
      ]);

      const totalPages = Math.ceil(total / limit);
      const mappedItems = items?.map(item => this.mapcountry(item)) ?? [];

      return {
        items:mappedItems,
        total,
        currentPage: page,
        totalPages,
        limit,
        dropdown,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_COUNTRY_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        "Error occurred while listing countries"
      );

      throw error;
    }
  }

  async updateCountry(id: string, dto: UpdateGeneralCountryDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<GeneralCountry>('generalCountry', {
        id,
        isDeleted: false,
      });
      if (!existing) {
        this.logger.warn(
          { action: 'UPDATE_COUNTRY_NOT_FOUND', countryId: id },
          'Country not found for update'
        );
        return ResponseFactory.notFound(ResponseMessages.GENERAL_COUNTRY.NOT_FOUND)
      }

      if (
        (dto.name && dto.name !== existing.name) ||
        (dto.code && dto.code !== existing.code)
      ) {
        const duplicate = await this.repo.findFirst<GeneralCountry>('generalCountry', {
          name: dto.name ?? existing.name,
          code: dto.code ?? existing.code,
          isDeleted: false,
        });

        if (duplicate && duplicate.id !== id) {
          this.logger.warn(
            {
              action: 'UPDATE_COUNTRY_DUPLICATE',
              countryId: id,
              name: dto.name ?? existing.name,
              code: dto.code ?? existing.code,
            },
            'Duplicate country found while updating'
          );
          return ResponseFactory.conflict(`Country with name '${dto.name ?? existing.name}' already exists`)
        }
      }

      const finalName = dto.name ?? existing.name;
      const finalCode = dto.code ?? existing.code;
      const displayName = finalCode ? `${finalName} (${finalCode})` : finalName;

      const updated = await this.repo.update<GeneralCountry, Partial<GeneralCountry>>(
        'generalCountry',
        { id },
        {
          name: finalName,
          code: finalCode,
          displayName,
          logo: dto.logo ?? existing.logo,
          isActive: dto.isActive ?? existing.isActive,
          updatedAt: new Date(),
        }
      );
      this.logger.info(
        {
          action: 'UPDATE_COUNTRY_SUCCESS',
          countryId: id,
          updatedFields: Object.keys(dto),
        },
        'Country updated successfully'
      );

      await this.auditHelper
        .log({
          entityTypeId: 'generalCountry',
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
        .catch(err => console.error('Audit log failed', err));
          const mappedCountry = this.mapcountry(updated);

        return mappedCountry;
    }
    catch (error) {

      this.logger.error(
        { action: 'UPDATE_CITY_ERROR', id, error: error.message, stack: error.stack },
        'Error occurred while updating city'
      );

      await this.auditHelper.log({
        entityTypeId: 'generalCountry',
        entityId: id,
        actionDesc: 'UPDATE',
        sourceService: 'master-management-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedBy: meta?.createdBy,
        performedByName: meta?.username,
        eventCategory: 'DOMAIN',

      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }
  }

  async deleteCountry(ids: string[], meta?: any): Promise<{ message: string; deletedIds: string[] }> {
    try {
      const idArray = Array.isArray(ids) ? ids : [ids];
      const validIds = idArray.filter(id => id && id.trim() !== '');

      if (validIds.length === 0) {
        return ResponseFactory.notFound('No valid IDs provided for deletion')
      }

      const existingCountries = await this.repo.findAll<GeneralCountry>('generalCountry', {
        where: {
          id: { in: validIds },
          isDeleted: false
        },
      });

      const foundIds = existingCountries.map(country => country.id);
      const notFoundIds = validIds.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        return ResponseFactory.notFound(`Countries with IDs ${notFoundIds.join(', ')} not found or already deleted`)
      }

      // for (const country of existingCountries) {
      //   try {
      //     if (country.logo) {

      //       await this.fileUploadService.deleteFile('general_country', country.logo).catch((error) => {
      //         this.logger.warn(
      //           `Failed to delete logo for country ${country.id}: ${error.message}`
      //         );
      //       });
      //     }

      //     await this.repo.update<GeneralCountry, Partial<GeneralCountry>>(
      //       'generalCountry',
      //       { id: country.id },
      //       {
      //         isDeleted: true,
      //         isActive: false,
      //         deletedAt: new Date()
      //       }
      //     );

      //   } catch (error) {
      //     this.logger.error(
      //       `Error deleting country ${country.id}: ${error.message}`,
      //       error.stack
      //     );
      //   }
      // }
      await this.auditHelper.log({
        entityTypeId: 'generalCountry',
        entityId: foundIds.join(','),
        actionDesc: 'DELETE',
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        sourceService: 'master-management-svc',
        severity: 'INFO',
        deltaData: { deletedIds: foundIds },
        eventCategory: 'DOMAIN',
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));

      return {
        message: `Successfully deleted ${foundIds.length} country(ies).`,
        deletedIds: foundIds,
      };
    }
    catch (error) {
      this.logger.error(
        { error, ids },
        'Error while deleting cities'
      ); await this.auditHelper
        .log({
          entityTypeId: 'generalCountry',
          entityId: Array.isArray(ids) ? ids.join(',') : ids,
          actionDesc: 'DELETE',
          eventCategory: 'DOMAIN',
          sourceService: 'master-management-svc',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
        })
        .catch(err => console.error('Audit log failed', err));

      throw error;

    }
  }



}