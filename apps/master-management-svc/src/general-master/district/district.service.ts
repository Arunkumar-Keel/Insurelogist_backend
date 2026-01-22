import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralDistrictDto, UpdateGeneralDistrictDto } from './dto/district.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { buildQueryOptions, DROPDOWN_FIELDS } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { GeneralState } from '../state/interface/state.interface';
import { ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { GeneralDistrict } from './interface/district.interface';
import { GeneralCountry } from '../country/interface/country.interface';
import type { Logger } from 'pino';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';

@Injectable()
export class DistrictService {
  private readonly repo: RepositoryService;

  constructor(private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {
    this.repo = new RepositoryService(prisma);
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

      return newDistrict;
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
      const district = await this.repo.findActiveById<GeneralDistrict>('generalDistrict',
        id,
      );

      if (!district) {
        this.logger.warn({ action: 'GET_DISTRICT_NOT_FOUND', id }, 'District not found');

        return ResponseFactory.notFound(ResponseMessages.GENERAL_DISTRICT.NOT_FOUND);
      }

      const state = district.stateId
        ? await this.repo.findFirst<GeneralState>('generalState', {
          id: district.stateId,
          isDeleted: false,
        })
        : undefined;

      const country =
        state?.countryId &&
        (await this.repo.findFirst<GeneralCountry>('generalCountry', {
          id: state.countryId,
          isDeleted: false,
        }));

      const formattedCountry = country && {
        id: country.id,
        name: country.name,
        code: country.code,
        displayName: country.displayName,
      };

      const formattedState = state && {
        id: state.id,
        countryId: state.countryId,
        name: state.name,
        code: state.code,
        displayName: state.displayName,
        country: formattedCountry,
      };

      const result = {
        id: district.id,
        stateId: district.stateId,
        name: district.name,
        displayName: district.displayName,
        isActive: district.isActive,
        createdBy: district.createdBy,
        updatedBy: district.updatedBy,
        createdAt: district.createdAt,
        updatedAt: district.updatedAt,
        state: formattedState,
      };

      this.logger.info(
        { action: 'GET_DISTRICT_SUCCESS', id, districtName: district.name },
        'District details fetched successfully'
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'generalDistrict',
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'master-management-svc',
          severity: 'INFO',
          deltaData: district,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      }
      return result;
    } catch (error) {
      this.logger.error(
        { action: 'GET_DISTRICT_ERROR', id, error: error.message, stack: error.stack },
        'Error while fetching district'
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'generalDistrict',
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'master-management-svc',
          severity: 'ERROR',
          requestId: meta?.requestId,
          metadata: { error: error.message },
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedBy: meta?.createdBy,
          performedByName: meta?.username,
          eventCategory: 'DOMAIN',
        }).catch(err => console.error('Audit log failed', err));
      }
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
      filters.isDeleted = false;

      const queryOptions = buildQueryOptions({
        entityName: 'district',
        filters,
        searchTerm,
        sortBy,
        sortOrder,
        page,
        limit,
        dropdown,
        deletedField: 'deleted',
      });
      const { dropdown: _unused, ...repoQuery } = queryOptions;

      const selectFields = dropdown
        ? Object.fromEntries((DROPDOWN_FIELDS['district'] || []).map(f => [f, true]))
        : {
          id: true,
          stateId: true,
          name: true,
          displayName: true,
          isActive: true,
          createdBy: true,
          updatedBy: true,
          createdAt: true,
          updatedAt: true,
        };

      if (dropdown) {
        const items = await this.repo.findAll<GeneralDistrict>('generalDistrict', {
          where: repoQuery.where,
          orderBy: repoQuery.orderBy,
          select: selectFields,
        });

        return {
          items,
          total: items.length,
          currentPage: 1,
          totalPages: 1,
          limit: items.length,
        };
      }

      const [items, total] = await this.repo.runInTransaction(async () => [
        await this.repo.findAll<GeneralDistrict>('generalDistrict', {
          where: repoQuery.where,
          skip: repoQuery.skip,
          take: repoQuery.take,
          orderBy: repoQuery.orderBy,
          select: selectFields,
        }),
        await this.repo.count<GeneralDistrict>('generalDistrict', repoQuery.where),
      ]);

      const stateIds = Array.from(new Set(items.map(d => d.stateId).filter(Boolean)));
      const states = await this.repo.findAll<GeneralState>('generalState', {
        where: { id: { in: stateIds }, isDeleted: false },
        select: {
          id: true,
          countryId: true,
          name: true,
          code: true,
          displayName: true,
        },
      });

      const countryIds = Array.from(new Set(states.map(s => s.countryId).filter(Boolean)));
      const countries = await this.repo.findAll<GeneralCountry>('generalCountry', {
        where: { id: { in: countryIds }, isDeleted: false },
        select: {
          id: true,
          name: true,
          code: true,
          displayName: true,
        },
      });

      const mappedItems = items.map(d => {
        const state = states.find(s => s.id === d.stateId) || null;
        const country = state ? countries.find(c => c.id === state.countryId) || null : null;

        return {
          id: d.id,
          name: d.name,
          displayName: `${state?.name} (${state?.code})`,
          isActive: d.isActive,
          createdBy: d.createdBy,
          updatedBy: d.updatedBy,
          createdAt: d.createdAt?.toISOString() ?? null,
          updatedAt: d.updatedAt?.toISOString() ?? null,
          state: state
            ? {
              id: state.id,
              name: state.name,
              code: state.code,
              displayName: state.displayName,
              country,
              isActive: state.isActive,
            }
            : null,
          country,
        };
      });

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
          action: "LIST_DISTRICT_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
          page,
          limit,
        },
        "Error occurred while listing District"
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
      return updated;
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