import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralCityDto, UpdateGeneralCityDto } from './dto/city.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { GeneralCity } from './interface/city.interface';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { GeneralDistrict } from '../district/interface/district.interface';
import { GeneralState } from '../state/interface/state.interface';
import { GeneralCountry } from '../country/interface/country.interface';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
@Injectable()
export class CityService {
  private readonly repo: RepositoryService;

  constructor(private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createGeneralCity(dto: CreateGeneralCityDto, meta?: any) {
    try {
      const district = await this.repo.findFirst<GeneralCity>('generalDistrict', {
        id: dto.districtId,
        isDeleted: false,
      });

      if (!district) {
        this.logger.warn(
          { action: 'CREATE_CITY_DISTRICT_NOT_FOUND', districtId: dto.districtId },
          'District not found while creating city'
        );
        return ResponseFactory.notFound(ResponseMessages.GENERAL_DISTRICT.NOT_FOUND);
      }

      const existingCity = await this.repo.findFirst<GeneralCity>('generalCity', {
        districtId: dto.districtId,
        OR: [
          { name: dto.name },
        ].filter(Boolean),
        isDeleted: false,
      } as any);

      if (existingCity) {
        this.logger.warn(
          { action: 'CREATE_CITY_DUPLICATE', cityName: dto.name },
          'City already exists in this district'
        );
        return ResponseFactory.conflict(ResponseMessages.GENERAL_CITY.ALREADY_EXISTS
        );
      }

      const data: Partial<GeneralCity> = {
        districtId: dto.districtId,
        name: dto.name,
        displayName: `${dto.name} (${district.name})`,
        isActive: dto.isActive ?? true,
      };
      const newCity = await this.repo.create<GeneralCity, Partial<GeneralCity>>(
        'generalCity',
        data
      );
      this.logger.info(
        { action: 'CREATE_CITY_SUCCESS', cityId: newCity.id, name: newCity.name },
        'City created successfully'
      );

      await this.auditHelper.log({
        entityTypeId: 'generalCity',
        entityId: newCity.id,
        actionDesc: 'CREATE',
        sourceService: 'master-service',
        severity: 'INFO',
        fullAfterData: newCity,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));

      return newCity;
    } catch (error) {
      this.logger.error(
        { action: 'CREATE_CITY_ERROR', error: error.message },
        'Error occurred while creating city'
      );

      await this.auditHelper.log({
        entityTypeId: 'generalCity',
        actionDesc: 'CREATE_ERROR',
        sourceService: 'master-service',
        severity: 'ERROR',
        metadata: { error: error.message },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }
  }




  async getCity(id: string, meta?: any) {
    try {
      const city = await this.repo.findFirst<GeneralCity>('generalCity', {
        id,
        isDeleted: false,
      });

      if (!city) {
        this.logger.warn(
          { action: 'GET_CITY_NOT_FOUND', cityId: id },
          `City with ID ${id} not found`
        );

        await this.auditHelper.log({
          entityTypeId: 'generalCity',
          entityId: id,
          actionDesc: 'GET_CITY_NOT_FOUND',
          sourceService: 'master-service',
          severity: 'WARN',
          metadata: { message: `City with ID ${id} not found` },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        });

        return ResponseFactory.notFound(`City with ID ${id} not found`);
      }
      const district = city.districtId
        ? await this.repo.findFirst<GeneralDistrict>('generalDistrict', {
          id: city.districtId,
          isDeleted: false,
        })
        : undefined;

      const state = district?.stateId
        ? await this.repo.findFirst<GeneralState>('generalState', {
          id: district.stateId,
          isDeleted: false,
        })
        : undefined;

      const country = state?.countryId
        ? await this.repo.findFirst<GeneralCountry>('generalCountry', {
          id: state.countryId,
          isDeleted: false,
        })
        : undefined;

      const result = {
        id: city.id,
        districtId: city.districtId,
        name: city.name,
        displayName: city.displayName,
        isActive: city.isActive,
        createdBy: city.createdBy,
        updatedBy: city.updatedBy,
        createdAt: city.createdAt,
        updatedAt: city.updatedAt,
        district: district
          ? {
            id: district.id,
            name: district.name,
            displayName: district.displayName,
            state: state
              ? {
                id: state.id,
                name: state.name,
                displayName: state.displayName,
                country: country
                  ? {
                    id: country.id,
                    name: country.name,
                    displayName: country.displayName,
                  }
                  : null,
              }
              : null,
          }
          : null,
      };

      this.logger.info(
        { action: 'GET_CITY_SUCCESS', cityId: id },
        `Fetched city details successfully`
      );

      await this.auditHelper.log({
        entityTypeId: 'generalCity',
        entityId: id,
        actionDesc: 'GET_CITY',
        sourceService: 'master-service',
        severity: 'INFO',
        fullAfterData: result,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));

      return result;
    } catch (error) {
      this.logger.error(
        { action: 'GET_CITY_ERROR', error: error.message, cityId: id },
        'Error occurred while fetching city details'
      );

      await this.auditHelper.log({
        entityTypeId: 'generalCity',
        entityId: id,
        actionDesc: 'GET_CITY_ERROR',
        sourceService: 'master-service',
        severity: 'ERROR',
        metadata: { error: error.message },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }
  }


  async listCity(
    page?: number,
    limit?: number,
    filters: Record<string, any> = {},
    sortBy: string = "createdAt",
    sortOrder: "asc" | "desc" = "desc",
    searchTerm?: string,
    dropdown: boolean = false
  ): Promise<{
    items: any[];
    total: number;
    currentPage?: number;
    totalPages?: number;
    limit?: number;
  }> {
    if (dropdown) {
      const { where, orderBy, select } = buildQueryOptions({
        entityName: "city",
        filters,
        sortBy,
        sortOrder,
        searchTerm,
        dropdown: true,
      });

      const items = await this.repo.findAll<GeneralCity>("generalCity", {
        where,
        orderBy,
        select,
      });

      return {
        items,
        total: items.length,
        currentPage: 0,
        totalPages: 0,
        limit: 0,
      };
    }

    const parsedPage = page && page > 0 ? Number(page) : 1;
    const parsedLimit = limit && limit > 0 ? Number(limit) : 10;
    const skip = (parsedPage - 1) * parsedLimit;

    const { where, orderBy } = buildQueryOptions({
      entityName: "city",
      filters,
      sortBy,
      sortOrder,
      searchTerm,
    });

    // --- FILTERS ---
    if (filters.countryId || filters.stateId) {
      where.district = where.district || {};
      where.district.state = where.district.state || {};

      if (filters.countryId) {
        where.district.state.countryId = filters.countryId;
        delete where.countryId;
      }

      if (filters.stateId) {
        where.district.state.id = filters.stateId;
        delete where.stateId;
      }
    }

    // --- FETCH DATA ---
    const [items, total] = await Promise.all([
      this.repo.findAll<GeneralCity>("generalCity", {
        where,
        orderBy,
        skip,
        take: parsedLimit,
        select: {
          id: true,
          districtId: true,
          name: true,
          displayName: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          district: {
            select: {
              id: true,
              name: true,
              displayName: true,
              stateId: true,
              state: {
                select: {
                  id: true,
                  name: true,
                  displayName: true,
                  countryId: true,
                  country: {
                    select: {
                      id: true,
                      name: true,
                      displayName: true,

                    },
                  },
                },
              },
            },
          },
        },
      }),
      this.repo.count<GeneralCity>("generalCity", where),
    ]);

    const totalPages = Math.ceil(total / parsedLimit);

    return {
      items,
      total,
      currentPage: parsedPage,
      totalPages,
      limit: parsedLimit,
    };
  }





  async updateCity(id: string, dto: UpdateGeneralCityDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<GeneralCity>('generalCity', {
        id,
        isDeleted: false,
      });

      if (!existing) {
        this.logger.warn({ action: 'UPDATE_CITY_NOT_FOUND', id });
        await this.auditHelper.log({
          entityTypeId: 'generalCity',
          entityId: id,
          actionDesc: 'UPDATE_CITY_NOT_FOUND',
          sourceService: 'master-service',
          severity: 'WARN',
          metadata: { message: 'City not found' },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        });
        return ResponseFactory.notFound(ResponseMessages.GENERAL_CITY.NOT_FOUND);
      }
      const finalDistrictId = dto.districtId ?? existing.districtId;
      const finalName = dto.name ?? existing.name;
      if (dto.name && dto.name !== existing.name) {
        const duplicate = await this.repo.findFirst<GeneralCity>('generalCity', {
          districtId: finalDistrictId,
          name: dto.name,
          isDeleted: false,
        });

        if (duplicate && duplicate.id !== id) {
          this.logger.warn({ action: 'UPDATE_CITY_DUPLICATE', name: finalName });
          await this.auditHelper.log({
            entityTypeId: 'generalCity',
            entityId: id,
            actionDesc: 'UPDATE_CITY_DUPLICATE',
            sourceService: 'master-service',
            severity: 'WARN',
            metadata: { duplicateCityId: duplicate.id, name: finalName },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          });
          return ResponseFactory.conflict(ResponseMessages.GENERAL_CITY.ALREADY_EXISTS);
        }
      }
      const district = await this.repo.findFirst<GeneralDistrict>('generalDistrict', {
        id: finalDistrictId,
        isDeleted: false,
      });

      if (!district) {
        this.logger.warn({ action: 'UPDATE_CITY_DISTRICT_NOT_FOUND', districtId: finalDistrictId });
        await this.auditHelper.log({
          entityTypeId: 'generalCity',
          entityId: id,
          actionDesc: 'UPDATE_CITY_DISTRICT_NOT_FOUND',
          sourceService: 'master-service',
          severity: 'WARN',
          metadata: { districtId: finalDistrictId },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        });
        return ResponseFactory.notFound(ResponseMessages.GENERAL_DISTRICT.NOT_FOUND);
      }
      const displayName = `${finalName} (${district.name})`;
      const updated = await this.repo.update<GeneralCity, Partial<GeneralCity>>(
        'generalCity',
        { id },
        {
          districtId: finalDistrictId,
          name: finalName,
          displayName,
          isActive: dto.isActive ?? existing.isActive,
        }
      );
      this.logger.info(
        { action: 'UPDATE_CITY_SUCCESS', id },
        `City updated successfully`
      );

      await this.auditHelper.log({
        entityTypeId: 'generalCity',
        entityId: id,
        actionDesc: 'UPDATE_CITY',
        sourceService: 'master-service',
        severity: 'INFO',
        fullBeforeData: existing,
        fullAfterData: updated,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));
      return updated
    } catch (error) {

      this.logger.error(
        { action: 'UPDATE_CITY_ERROR', id, error: error.message, stack: error.stack },
        'Error occurred while updating city'
      );

      await this.auditHelper.log({
        entityTypeId: 'generalCity',
        entityId: id,
        actionDesc: 'UPDATE_CITY_ERROR',
        sourceService: 'master-service',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }
  }

  async deleteCity(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids.split(',').map(id => id.trim()).filter(Boolean);

      if (idArray.length === 0) {
        return ResponseFactory.validationError([
          { code: 'INVALID_ARGUMENT', message: 'No valid IDs provided for deletion' },
        ]);
      }
      const existing = await this.repo.findAll<GeneralCity>('generalCity', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map(c => c.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));
      if (notFoundIds.length > 0) {
        this.logger.warn(
          { notFoundIds },
          'Some city IDs not found or already deleted'
        );


        return ResponseFactory.notFound(
          `Cities with IDs ${notFoundIds.join(', ')} not found or already deleted`
        );
      }

      await Promise.all(
        foundIds.map(id =>
          this.repo.update<GeneralCity, Partial<GeneralCity>>(
            'generalCity',
            { id },
            { isDeleted: true, updatedAt: new Date() }
          )
        )
      );

      this.logger.info(
        { userId: meta?.userId, deletedIds: foundIds },
        `Deleted ${foundIds.length} cities`
      );

      await this.auditHelper
        .log({
          entityTypeId: 'generalCity',
          entityId: foundIds.join(','),
          actionDesc: 'DELETE',
          sourceService: 'master-service',
          severity: 'INFO',
          fullAfterData: { deletedIds: foundIds },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch(err => console.error('Audit log failed', err));

      this.logger.info(
        {
          action: 'DELETE_CITY_SUCCESS',
          deletedIds: foundIds,
          userId: meta?.userId,
        },
        `Successfully deleted ${foundIds.length} cities`
      );

      return ResponseFactory.success(
        { deletedIds: foundIds },
        ResponseMessages.GENERAL_CITY.DELETE_SUCCESS
      );
    } catch (error) {
      this.logger.error(
        { error, ids },
        'Error while deleting cities'
      ); await this.auditHelper
        .log({
          entityTypeId: 'generalCity',
          entityId: Array.isArray(ids) ? ids.join(',') : ids,
          actionDesc: 'DELETE',
          sourceService: 'master-service',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch(err => console.error('Audit log failed', err));

      throw error;

    }
  }


  //   async citySearch(dto: SearchGeneralCityDto) {
  //     const { page = 1, limit = 10, search } = dto;
  //     const skip = (page - 1) * limit;
  //     const where: any = { deleted: false };

  //     if (search && search.trim() !== '') {
  //       const term = search.trim();
  //       where.OR = [
  //         { name: { contains: term, mode: 'insensitive' } },
  //       ];
  //     }

  //     const [cities, total] = await this.prisma.$transaction([
  //       this.prisma.generalCitauy.findMany({
  //         skip,
  //         take: limit,
  //         where,
  //         include: { district: { include: { state: true } } },
  //         orderBy: { createdAt: 'desc' },
  //       }),
  //       this.prisma.generalCity.count({ where }),
  //     ]);

  //     return {
  //       items: cities.map(c => ({
  //         id: c.id,
  //         iplCityId: c.iplCityId,
  //         districtId: c.districtId,
  //         name: c.name,
  //         displayName: c.displayName,
  //         active: c.active,
  //         createdBy: c.createdBy,
  //         updatedBy: c.updatedBy,
  //         deleted: c.deleted,
  //         district: c.district
  //           ? {
  //               id: c.district.id,
  //               iplDistrictId: c.district.iplDistrictId,
  //               name: c.district.name,
  //               displayName: c.district.displayName,
  //               state: c.district.state
  //                 ? {
  //                     id: c.district.state.id,
  //                     iplStateId: c.district.state.iplStateId,
  //                     name: c.district.state.name,
  //                     displayName: c.district.state.displayName,
  //                   }
  //                 : null,
  //             }
  //           : null,
  //       })),
  //       total,
  //       page,
  //       limit,
  //       totalPages: Math.ceil(total / limit),
  //     };
  //   }
}