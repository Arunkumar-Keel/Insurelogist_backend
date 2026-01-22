import { Inject, Injectable } from '@nestjs/common';
import { CreateRTODto, UpdateRTODto } from './dto/rto.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';
import { MOTORRTO } from './interface/rto.interface';

@Injectable()
export class RtoService {
  private readonly repo: RepositoryService;

  constructor(private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createRTO(payload: { meta?: any } & CreateRTODto) {
    const { meta, ...dto } = payload;
    try {
      const city = await this.repo.findOne<{ id: string; name: string; isDeleted: boolean }>(
        'generalCity',
        { id: dto.cityId, isDeleted: false },
        { name: true }
      );

      if (!city) {
        this.logger.warn({ action: 'CREATE_RTO_CITY_NOT_FOUND', cityId: dto.cityId });
        return ResponseFactory.notFound(ResponseMessages.GENERAL_CITY.NOT_FOUND);
      }
      const [rtoRegion, rtoZone] = await Promise.all([
        this.repo.findOne('motorKeyValueStore', { id: dto.rtoRegionId, isDeleted: false }),
        this.repo.findOne('motorKeyValueStore', { id: dto.rtoZoneId, isDeleted: false }),
      ]);

      if (!rtoRegion || !rtoZone) {
        return ResponseFactory.notFound(ResponseMessages.MOTOR_RTO.RTO_NOT_FOUND);
      }
      const existingCity = await this.repo.findFirst('motorRto', {
        name: dto.name,
        isDeleted: false,
      });

      if (existingCity) {
        this.logger.warn({ action: 'CREATE_RTO_DUPLICATE', name: dto.name });
        return ResponseFactory.conflict(ResponseMessages.MOTOR_RTO.ALREADY_EXISTS
        );
      }


      const rto = await this.repo.create<MOTORRTO, Partial<MOTORRTO>>(
        'motorRto',
        {
          name: dto.name,
          rtoCode: dto.rtoCode,
          cityId: dto.cityId,
          displayName: `${dto.name} - ${city.name}`,
          rtoRegionId: dto.rtoRegionId,
          rtoZoneId: dto.rtoZoneId,
          isActive: dto.isActive ?? true,
          createdBy: meta?.createdBy,
        }
      );

      this.logger.info({ action: 'CREATE_RTO_SUCCESS', rtoId: rto.id }, 'RTO created successfully');
      await this.auditHelper.log({
        entityTypeId: 'motorRto',
        entityId: rto.id,
        actionDesc: 'CREATE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        deltaData: rto,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      });
      return rto;
    } catch (error) {
      this.logger.error({ action: 'CREATE_RTO_ERROR', error: error.message }, 'Error creating RTO');
      await this.auditHelper.log({
        entityTypeId: 'motorRto',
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
      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }
  }

  async getRTO(id: string, meta?: any) {
    try {
      const rto = await this.repo.findActiveById<any>(
        'motorRto',
        id,
        {
          id: true,
          name: true,
          displayName: true,
          rtoCode: true,
          isActive: true,
          isDeleted: true,
          createdAt: true,
          updatedAt: true,
          rtoRegionId: true,
          rtoZoneId: true,
          cityId: true,
          city: {
            select: {
              id: true,
              name: true,
              displayName: true,
              district: {
                select: {
                  id: true,
                  name: true,
                  displayName: true,
                  state: {
                    select: {
                      id: true,
                      name: true,
                      displayName: true,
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
          },
          rtoRegion: { select: { id: true, keyName: true } },
          rtoZone: { select: { id: true, keyName: true } },
        }
      );

      if (!rto) {
        this.logger.warn({ action: 'GET_RTO_NOT_FOUND', id });
        return ResponseFactory.notFound(ResponseMessages.MOTOR_RTO.NOT_FOUND);
      }

      const result = {
        id: rto.id,
        name: rto.name,
        displayName: rto.displayName,
        rtocode: rto.rtoCode,
        isActive: rto.isActive,
        isDeleted: rto.isDeleted,
        createdAt: rto.createdAt,
        updatedAt: rto.updatedAt,
        rtoRegionId: rto.rtoRegionId,
        rtoZoneId: rto.rtoZoneId,
        cityId: rto.cityId,

        city: rto.city
          ? {
            id: rto.city.id,
            name: rto.city.name,
            displayName: rto.city.displayName,
            district: rto.city.district
              ? {
                id: rto.city.district.id,
                name: rto.city.district.name,
                displayName: rto.city.district.displayName,
                state: rto.city.district.state
                  ? {
                    id: rto.city.district.state.id,
                    name: rto.city.district.state.name,
                    displayName: rto.city.district.state.displayName,
                    country: rto.city.district.state.country
                      ? {
                        id: rto.city.district.state.country.id,
                        name: rto.city.district.state.country.name,
                        displayName:
                          rto.city.district.state.country.displayName,
                      }
                      : null,
                  }
                  : null,
              }
              : null,
          }
          : null,

        rtoRegion: rto.rtoRegion
          ? {
            id: rto.rtoRegion.id,
            keyName: rto.rtoRegion.keyName,
          }
          : null,

        rtoZone: rto.rtoZone
          ? {
            id: rto.rtoZone.id,
            keyName: rto.rtoZone.keyName,
          }
          : null,
      };
      this.logger.info({ action: 'GET_RTO_SUCCESS', id });
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'motorRto',
          entityId: result.id,
          actionDesc: 'VIEW',
          sourceService: 'master-management-svc',
          severity: 'INFO',
          deltaData: result,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => console.error('Audit log failed', err));
      } return result
    } catch (error) {
      this.logger.error(
        { action: 'VIEW_ERRoR', error: error.message },
        'Failed to create rto',
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'motorRto',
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
        }).catch(err => console.error('Audit log failed', err));
      }
      throw error;
    }
  }

  async listRTO(pagination: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    try {
      const {
        page = 1,
        limit = 10,
        filters = {},
        sortBy,
        sortOrder,
        searchTerm,
        dropdown = false,
      } = pagination;

      // Build query options
      const { where, orderBy, take, skip, select } = buildQueryOptions({
        entityName: 'rto',
        filters,
        sortBy,
        sortOrder,
        searchTerm,
        page,
        limit,
        dropdown,
      });

      // Base query
      const repoQuery: any = { where, orderBy };

      if (!dropdown) {
        if (take) repoQuery.take = take;
        if (skip) repoQuery.skip = skip;
        repoQuery.include = {
          city: {
            select: {
              id: true,
              name: true,
              displayName: true,
              district: {
                select: {
                  id: true,
                  name: true,
                  displayName: true,
                  state: {
                    select: {
                      id: true,
                      name: true,
                      displayName: true,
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
          },
          rtoRegion: { select: { id: true, keyName: true } },
          rtoZone: { select: { id: true, keyName: true } },
        };
      } else if (select) {
        repoQuery.select = select;
      }

      // Fetch data
      const items = await this.repo.findAll<any>('motorRto', repoQuery);
      const total = dropdown ? items.length : await this.repo.count('motorRto', where);

      // Format response
      const responseItems = items.map((rto) => {
        if (dropdown) return rto;

        return {
          id: rto.id,
          displayName: rto.displayName,
          name: rto.name,
          rtoCode: rto.rtoCode,
          isActive: rto.isActive,
          deleted: rto.isDeleted,
          iplRtoId: rto.iplRtoId,
          iplCityId: rto.iplCityId,
          rtoRegionId: rto.rtoRegionId,
          rtoZoneId: rto.rtoZoneId,
          createdBy: rto.createdBy,
          updatedBy: rto.updatedBy,
          createdAt: rto.createdAt,
          updatedAt: rto.updatedAt,

          city: rto.city
            ? {
              id: rto.city.id,
              name: rto.city.name,
              displayName: rto.city.displayName,
              district: rto.city.district
                ? {
                  id: rto.city.district.id,
                  name: rto.city.district.name,
                  displayName: rto.city.district.displayName,
                  state: rto.city.district.state
                    ? {
                      id: rto.city.district.state.id,
                      name: rto.city.district.state.name,
                      displayName: rto.city.district.state.displayName,
                      country: rto.city.district.state.country
                        ? {
                          id: rto.city.district.state.country.id,
                          name: rto.city.district.state.country.name,
                          displayName:
                            rto.city.district.state.country.displayName,
                        }
                        : null,
                    }
                    : null,
                }
                : null,
            }
            : null,

          rtoRegion: rto.rtoRegion
            ? {
              id: rto.rtoRegion.id,
              keyName: rto.rtoRegion.keyName,
            }
            : null,

          rtoZone: rto.rtoZone
            ? {
              id: rto.rtoZone.id,
              keyName: rto.rtoZone.keyName,
            }
            : null,
        };
      });

      return {
        items: responseItems,
        total,
        page: dropdown ? 0 : page,
        limit: dropdown ? items.length : limit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_MOTOR_RTO_ERROR",
          error: error.message,
          stack: error.stack,

        },
        "Error occurred while listing motor rto"
      );

      throw error;
    }
  }

  async updateRTO(id: string, dto: UpdateRTODto, meta?: any) {
    try {

      const existing = await this.repo.findOne<any>('motorRto', { id, isDeleted: false });

      if (!existing) {
        this.logger.warn({ action: 'UPDATE_RTO_NOT_FOUND', id });

        return ResponseFactory.notFound(ResponseMessages.MOTOR_RTO.NOT_FOUND);
      }

      const cityIdToUse = dto.cityId ?? existing.cityId;
      const city = await this.repo.findOne<any>('generalCity', { id: cityIdToUse, isDeleted: false });

      if (!city) {
        this.logger.warn({ action: 'UPDATE_RTO_CITY_NOT_FOUND', cityId: cityIdToUse });
        return ResponseFactory.notFound(ResponseMessages.GENERAL_CITY.NOT_FOUND);
      }

      const updatedDisplayName = `${dto.name ?? existing.name} - ${city.name}`;

      const updateData: Partial<any> = {
        name: dto.name ?? existing.name,
        rtoCode: dto.rtoCode ?? existing.rtoCode,
        displayName: updatedDisplayName,
        cityId: cityIdToUse,
        isActive: dto.isActive ?? existing.isActive,
        rtoRegionId: dto.rtoRegionId ?? existing.rtoRegionId,
        rtoZoneId: dto.rtoZoneId ?? existing.rtoZoneId,
        updatedAt: new Date(),
        updatedBy: meta?.createdBy,
      };

      const updatedRTO = await this.repo.update<any, Partial<any>>(
        'motorRto',
        { id },
        updateData
      );
      this.logger.info({ action: 'UPDATE_RTO_SUCCESS', id });
      await this.auditHelper.log({
        entityTypeId: 'motorRto',
        entityId: updatedRTO.id,
        actionDesc: 'UPDATE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        fullBeforeData: existing,
        fullAfterData: updatedRTO,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      });


      return updatedRTO
    }
    catch (error) {
      this.logger.error(
        { action: 'UPDATE_RTO_ERROR', error: error.message },
        'Failed to update rto',
      );
      await this.auditHelper.log({
        entityTypeId: 'motorRto',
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
      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }
  }

  async deleteRTO(ids: string[] | string, meta?: any) {
    try {

      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids.split(',').map(id => id.trim()).filter(Boolean);

      if (idArray.length === 0) {
        return ResponseFactory.validationError([
          { code: 'INVALID_ARGUMENT', message: 'No valid IDs provided for deletion' },
        ]);
      }
      const existing = await this.repo.findAll<any>('motorRto', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map(rto => rto.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          { action: 'DELETE_RTO_NOT_FOUND', ids: notFoundIds },
          `RTO(s) not found or already deleted`,
        );
        return ResponseFactory.notFound(
          `RTOs with IDs ${notFoundIds.join(', ')} not found or already deleted`
        );
      }

      await this.repo.updateMany(
        'motorRto',
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        }
      );

      this.logger.info(
        { action: 'DELETE_RTO_SUCCESS', ids: foundIds },
        'RTO(s) marked as deleted successfully',
      );
      await this.auditHelper.log({
        entityTypeId: 'motorRto',
        entityId: foundIds.join(','),
        actionDesc: 'DELETE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        deltaData: { deletedIds: foundIds },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => console.error('Audit log failed', err));
    } catch (error) {
      this.logger.error(
        { action: 'DELETE_INSURER_ERROR', error: error.message, stack: error.stack },
        'Error occurred while deleting insurer'
      );
      await this.auditHelper.log({
        entityTypeId: 'motorRto',
        entityId: Array.isArray(ids) ? ids.join(',') : ids,
        actionDesc: 'DELETE',
        sourceService: 'master-management-svc',
        severity: 'ERROR',
        metadata: { error: error.message },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => console.error('Audit log failed', err));
      throw error;
    }
  }

  //   async RTOSearch(dto: SearchGeneralRTODto) {
  //    const { page = 1, limit = 10, search } = dto;
  //    const skip = (page - 1) * limit;
  //    const where: any = { deleted: false };

  //    if (search && search.trim() !== '') {
  //      const term = search.trim();
  //      where.OR = [
  //        { displayName: { contains: term, mode: 'insensitive' } },
  //        { iplRtoId: { contains: term, mode: 'insensitive' } },
  //        { iplCityId: { contains: term, mode: 'insensitive' } },
  //        { iplDistrictId: { contains: term, mode: 'insensitive' } },
  //        { iplStateId: { contains: term, mode: 'insensitive' } },
  //      ];
  //    }

  //    const [rtoItems, total] = await this.prisma.$transaction([
  //      this.prisma.motorRto.findMany({
  //        skip,
  //        take: limit,
  //        where,
  //        orderBy: { createdAt: 'desc' },
  //        include: {
  //          city: true,
  //          district: true,
  //          state: true,
  //          rtoRegion: true,
  //          rtoZone: true,
  //        },
  //      }),
  //      this.prisma.motorRto.count({ where }),
  //    ]);

  //    const items = rtoItems.map((rto) => ({
  //      id: rto.id,
  //      displayName: rto.displayName,
  //      name: rto.name,
  //      rtoCode: rto.rtoCode,
  //      active: rto.active,
  //      deleted: rto.deleted,
  //      iplRtoId: rto.iplRtoId,
  //      iplCityId: rto.iplCityId,
  //      iplDistrictId: rto.iplDistrictId,
  //      iplStateId: rto.iplStateId,
  //      rtoRegionId: rto.rtoRegionId,
  //      iplRtoRegionId: rto.iplRtoRegionId,
  //      rtoZoneId: rto.rtoZoneId,
  //      iplRtoZoneId: rto.iplRtoZoneId,
  //      city: rto.city
  //        ? { id: rto.city.id, name: rto.city.name, displayName: rto.city.displayName }
  //        : null,
  //      district: rto.district
  //        ? { id: rto.district.id, name: rto.district.name, displayName: rto.district.displayName }
  //        : null,
  //      state: rto.state
  //        ? { id: rto.state.id, name: rto.state.name, displayName: rto.state.displayName }
  //        : null,
  //      rtoRegion: rto.rtoRegion
  //        ? { id: rto.rtoRegion.id, keyName: rto.rtoRegion.keyName}
  //        : null,
  //      rtoZone: rto.rtoZone
  //        ? { id: rto.rtoZone.id, keyName: rto.rtoZone.keyName}
  //        : null,
  //    }));

  //    return { items, total, page, limit };
  //  }



}
