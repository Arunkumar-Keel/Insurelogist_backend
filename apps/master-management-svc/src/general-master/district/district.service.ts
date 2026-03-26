import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralDistrictDto, UpdateGeneralDistrictDto } from './dto/district.dto';
import { buildQueryOptions, DROPDOWN_FIELDS } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { GeneralState } from '../state/interface/state.interface';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { GeneralDistrict } from './interface/district.interface';
import type { Logger } from 'pino';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';

@Injectable()
export class DistrictService {

  constructor(
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,
    @Inject('LOGGER') private readonly logger: Logger,
  ) { }

  private mapDistrict(item: any) {
    return {
      id: item?.id,
      stateId: item?.stateId,
      name: item?.name,
      displayName: item?.displayName,
      isActive: item?.isActive,
      createdBy: item?.createdBy,
      updatedBy: item?.updatedBy,
      createdAt: item?.createdAt,
      updatedAt: item?.updatedAt,
      state: item?.state
        ? {
          id: item?.state?.id,
          countryId: item?.state?.countryId,
          name: item?.state?.name,
          code: item?.state?.code,
          displayName: item?.state?.displayName,
          country: item?.state?.country
            ? {
              id: item?.state?.country?.id,
              name: item?.state?.country?.name,
              code: item?.state?.country?.code,
              displayName: item?.state?.country?.displayName,
            }
            : null,
        }
        : null,
    };
  }


  async createGeneralDistrict(payload: { meta?: any } & CreateGeneralDistrictDto) {
    const { meta, ...dto } = payload;

    try {
      const state = await this.repo.findFirst<GeneralState>('generalState', {
        id: dto.stateId,
        isDeleted: false,
      });

      if (!state) {
        this.logger.warn({ action: 'CREATE_DISTRICT_DUPLICATE', name: dto.name });

        return ResponseFactory.notFound(
          ResponseMessages.GENERAL_STATE.NOT_FOUND,
        );
      }
      const duplicate = await this.repo.findFirst<GeneralDistrict>(
        'generalDistrict',
        {
          stateId: dto.stateId,
          isDeleted: false,
          OR: [{ name: dto.name }].filter(Boolean),
        } as any
      );

      if (duplicate) {
        this.logger.warn({
          action: 'CREATE_DISTRICT_DUPLICATE',
          name: dto.name,
          stateId: dto.stateId,
          duplicateId: duplicate.id,
        });

        return ResponseFactory.conflict(ResponseMessages.GENERAL_DISTRICT.ALREADY_EXISTS);
      }
      const displayName = `${dto.name} (${state.code})`;
      const newDistrict = await this.repo.create<GeneralDistrict, Partial<GeneralDistrict>>(
        'generalDistrict',
        {
          stateId: dto.stateId,
          name: dto.name,
          displayName,
          isActive: dto.isActive ?? true,
          createdBy: dto.createdBy,
        },
      );
      this.logger.info({ action: 'CREATE_DISTRICT_SUCCESS', id: newDistrict.id }, 'District created');

      await this.auditHelper.log({
        entityTypeId: 'generalDistrict',
        entityId: newDistrict.id,
        actionDesc: 'CREATE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        deltaData: newDistrict,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        eventCategory: 'DOMAIN',
        performedBy: meta?.createdBy,
      }).catch(err => console.error('Audit log failed', err));
      const mappedDistrict = this.mapDistrict(newDistrict);
      return mappedDistrict;
    } catch (error) {
      this.logger.error({ action: 'CREATE_DISTRICT_ERROR', error: error.message, stack: error.stack });

      await this.auditHelper.log({
        entityTypeId: 'generalDistrict',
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
      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }
  }


  async getDistrict(id: string, meta?: any) {
    try {
      const district = await this.repo.findFirst<any>(
        'generalDistrict',
        {
          id,
          isDeleted: false,
          state: {
            isDeleted: false,
            country: {
              isDeleted: false,
            },
          },
        },
        undefined,
        {
          state: {
            include: {
              country: true,
            },
          },
        }
      );

      if (!district) {
        this.logger.warn({ action: 'GET_DISTRICT_NOT_FOUND', id });
        return ResponseFactory.notFound(ResponseMessages.GENERAL_DISTRICT.NOT_FOUND);
      }

      const mappedDistrict = this.mapDistrict(district);

      this.logger.info(
        { action: 'GET_DISTRICT_SUCCESS', id },
        'District details fetched successfully'
      );

      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'generalDistrict',
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'master-management-svc',
          severity: 'INFO',
          deltaData: mappedDistrict,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => console.error('Audit log failed', err));
      }

      return mappedDistrict;
    } catch (error) {
      this.logger.error(
        { action: 'GET_DISTRICT_ERROR', id, error: error.message },
        'Error while fetching district'
      );
      throw error;
    }
  }


  async listDistrict(
    page: number = 1,
    limit: number = 10,
    filters: Record<string, any> = {},
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    searchTerm?: string,
    dropdown: boolean = false
  ): Promise<{
    items: any[];
    total: number;
    currentPage: number;
    totalPages: number;
    limit: number;
  }> {
    try {
      const queryOptions = buildQueryOptions({
        entityName: 'district',
        filters,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: 'isDeleted',
      });

      const { dropdown: _unused, ...repoQuery } = queryOptions;

      const baseWhere = {
        ...repoQuery.where,
        isDeleted: false,
        state: {
          isDeleted: false,
          country: {
            isDeleted: false,
          },
        },
      };

      if (dropdown) {
        const items = await this.repo.findAll<GeneralDistrict>('generalDistrict', {
          where: baseWhere,
          orderBy: repoQuery.orderBy,
          select: Object.fromEntries(
            (DROPDOWN_FIELDS['district'] || []).map(f => [f, true])
          ),
        });

        return {
          items,
          total: items.length,
          currentPage: 1,
          totalPages: 1,
          limit: items.length,
        };
      }
      const whereCondition = {
        ...repoQuery.where,
        isDeleted: false,
        state: {
          is: {
            isDeleted: false,
            country: {
              is: {
                isDeleted: false,
              },
            },
          },
        },
      };

      const [items, total] = await this.repo.runInTransaction(async () => [
        await this.repo.findAll<GeneralDistrict>('generalDistrict', {
          where: whereCondition,
          skip: repoQuery.skip,
          take: repoQuery.take,
          orderBy: repoQuery.orderBy,
          include: {
            state: {
              include: {
                country: true,
              },
            },
          },
        }),

        await this.repo.count<GeneralDistrict>(
          'generalDistrict',
          whereCondition
        ),
      ]);

      const mappedItems = items?.map(item => this.mapDistrict(item)) ?? [];
      const totalPages = repoQuery.take ? Math.ceil(total / repoQuery.take) : 1;

      return {
        items: mappedItems,
        total,
        currentPage: page,
        totalPages,
        limit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: 'LIST_DISTRICT_ERROR',
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        'Error occurred while listing District'
      );
      throw error;
    }
  }


  async updateDistrict(id: string, dto: UpdateGeneralDistrictDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<GeneralDistrict>('generalDistrict', {
        id,
        isDeleted: false,
      });

      if (!existing) {
        this.logger.warn({ action: 'UPDATE_DISTRICT_NOT_FOUND', id });
        return ResponseFactory.notFound(ResponseMessages.GENERAL_DISTRICT.NOT_FOUND);
      }

      const finalStateId = dto.stateId ?? existing.stateId;
      const finalName = dto.name ?? existing.name;

      if (
        (dto.name && dto.name !== existing.name) ||
        (dto.stateId && dto.stateId !== existing.stateId)
      ) {
        const duplicate = await this.repo.findFirst<GeneralDistrict>(
          'generalDistrict',
          {
            stateId: finalStateId,
            isDeleted: false,
            OR: [
              { name: finalName },

            ].filter(Boolean),
          } as any
        );

        if (duplicate && duplicate.id !== id) {
          this.logger.warn({
            action: 'UPDATE_DISTRICT_DUPLICATE',
            id,
            duplicateId: duplicate.id,
            name: finalName,
          });


          return ResponseFactory.conflict(ResponseMessages.GENERAL_DISTRICT.ALREADY_EXISTS);
        }
      }

      const state = await this.repo.findFirst<GeneralState>('generalState', {
        id: finalStateId,
        isDeleted: false,
      });

      if (!state) {
        this.logger.warn({ action: 'UPDATE_DISTRICT_STATE_NOT_FOUND', stateId: finalStateId });
        return ResponseFactory.notFound(ResponseMessages.GENERAL_STATE.NOT_FOUND);
      }

      const displayName = `${finalName} (${state.code})`;

      const updated = await this.repo.update<GeneralDistrict, Partial<GeneralDistrict>>(
        'generalDistrict',
        { id },
        {
          stateId: finalStateId,
          name: finalName,
          displayName,
          isActive: dto.isActive ?? existing.isActive,
          updatedAt: new Date(),
          updatedBy: meta?.createdBy
        },
      );

      this.logger.info({ action: 'UPDATE_DISTRICT_SUCCESS', id }, 'District updated successfully');

      await this.auditHelper.log({
        entityTypeId: 'generalDistrict',
        entityId: updated.id,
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
      }).catch(err => console.error('Audit log failed', err));
      const mappedDistrict = this.mapDistrict(updated);
      return mappedDistrict;
    } catch (error) {
      this.logger.error({ action: 'UPDATE_DISTRICT_ERROR', id, error: error.message, stack: error.stack });

      await this.auditHelper.log({
        entityTypeId: 'generalDistrict',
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

      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }
  }


  async deleteDistrict(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids.split(',').map(id => id.trim()).filter(Boolean);

      if (idArray.length === 0) {
        return ResponseFactory.validationError([
          { code: 'INVALID_ARGUMENT', message: 'No valid IDs provided for deletion' },
        ]);
      }

      const existing = await this.repo.findAll<GeneralDistrict>('generalDistrict', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map(d => d.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn({ action: 'DELETE_DISTRICT_NOT_FOUND', notFoundIds });
        return ResponseFactory.notFound(
          `Districts with IDs ${notFoundIds.join(', ')} not found or already deleted`
        );
      }


      await this.repo.updateMany(
        'generalDistrict',
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        }
      );
      this.logger.info({ action: 'DELETE_DISTRICT_SUCCESS', deletedIds: foundIds });

      this.auditHelper.log({
        entityTypeId: 'generalDistrict',
        entityId: foundIds.join(','),
        actionDesc: 'DELETE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        requestId: meta?.requestId,
        deltaData: { deletedIds: foundIds },
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => console.error('Audit log failed', err));

    } catch (error) {
      this.logger.error({ action: 'DELETE_DISTRICT_ERROR', error: error.message, stack: error.stack });

      await this.auditHelper.log({
        entityTypeId: 'generalDistrict',
        entityId: Array.isArray(ids) ? ids.join(',') : ids,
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
      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }

  }



  //   async districtSearch(dto: SearchGeneralDistrictDto) {
  //     const { page = 1, limit = 10, search } = dto;
  //     const skip = (page - 1) * limit;

  //     const where: any = { deleted: false };

  //     if (search && search.trim() !== '') {
  //       const term = search.trim();
  //       where.OR = [
  //         { name: { contains: term, mode: 'insensitive' } },
  //         { displayName: { contains: term, mode: 'insensitive' } },
  //       ];
  //     }

  //     const [districts, total] = await this.prisma.$transaction([
  //       this.prisma.generalDistrict.findMany({
  //         skip,
  //         take: limit,
  //         where,
  //         orderBy: { createdAt: 'desc' },
  //         include: { state: true },
  //       }),
  //       this.prisma.generalDistrict.count({ where }),
  //     ]);

  //     return {
  //       items: districts.map(d => ({
  //         id: d.id,
  //         iplDistrictId: d.iplDistrictId,
  //         iplStateId: d.iplStateId,
  //         stateId: d.stateId,
  //         name: d.name,
  //         displayName: d.displayName,
  //         active: d.active,
  //         createdBy: d.createdBy,
  //         updatedBy: d.updatedBy,
  //         deleted: d.deleted,
  //         state: d.state
  //           ? {
  //               id: d.state.id,
  //               iplStateId: d.state.iplStateId,
  //               name: d.state.name,
  //               code: d.state.code,
  //               displayName: d.state.displayName,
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