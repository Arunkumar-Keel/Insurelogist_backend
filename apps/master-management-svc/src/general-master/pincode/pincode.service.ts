import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralPincodeDto, UpdateGeneralPincodeDto } from './dto/pincode.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { ResponseFactory } from '@app/shared';
import { GeneralCity } from '../city/interface/city.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { GeneralPincode } from './interface/pincode.interface';
import { GeneralDistrict } from '../district/interface/district.interface';
import { GeneralState } from '../state/interface/state.interface';
import { GeneralCountry } from '../country/interface/country.interface';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';

@Injectable()
export class PincodeService {
  private readonly repo: RepositoryService;

  constructor(private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {
    this.repo = new RepositoryService(prisma);
  }
async createGeneralPincode(dto: CreateGeneralPincodeDto,meta?: any) {
  try{
  const city = await this.repo.findFirst<GeneralCity>('generalCity', {
    id: dto.cityId,
    isDeleted: false,
  });

  if (!city) {
     this.logger.warn(
        { action: 'CREATE_PINCODE_CITY_NOT_FOUND', cityId: dto.cityId },
        'City not found while creating pincode'
      );

      await this.auditHelper.log({
        entityTypeId: 'generalPincode',
        entityId: dto.cityId,
        actionDesc: 'CREATE_FAILED',
        sourceService: 'master-service',
        severity: 'WARN',
        metadata: { reason: 'City not found' },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => this.logger.error('Audit log failed', err));
    return ResponseFactory.notFound(
ResponseMessages.GENERAL_CITY.NOT_FOUND    );
  }

  const existingPincode = await this.repo.findFirst<GeneralPincode>('generalPincode', {
    cityId: dto.cityId,
    pincode: dto.pincode,
    isDeleted: false,
  });

  if (existingPincode) {
    this.logger.warn(
        { action: 'CREATE_PINCODE_DUPLICATE', cityId: dto.cityId, pincode: dto.pincode },
        'Pincode already exists for this city'
      );

      // Audit log
      await this.auditHelper.log({
        entityTypeId: 'generalPincode',
        entityId: existingPincode.id,
        actionDesc: 'CREATE_DUPLICATE',
        sourceService: 'master-service',
        severity: 'WARN',
        metadata: { reason: 'Duplicate pincode' },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => this.logger.error('Audit log failed', err));
    return ResponseFactory.conflict(
ResponseMessages.GENERAL_PINCODE.ALREADY_EXISTS    );
  }

  const data: Partial<GeneralPincode> = {
    cityId: dto.cityId,
    pincode: dto.pincode,
    isActive: dto.isActive ?? true,
  };

  const newPincode = await this.repo.create<GeneralPincode, Partial<GeneralPincode>>(
    'generalPincode',
    data
  );
   this.logger.info(
      { action: 'CREATE_PINCODE_SUCCESS', pincodeId: newPincode.id, pincode: newPincode.pincode },
      'Pincode created successfully'
    );

    // Audit log success
    await this.auditHelper.log({
      entityTypeId: 'generalPincode',
      entityId: newPincode.id,
      actionDesc: 'CREATE',
      sourceService: 'master-service',
      severity: 'INFO',
      fullAfterData: {
        id: newPincode.id,
        cityId: newPincode.cityId,
        pincode: newPincode.pincode,
        isActive: newPincode.isActive,
      },
      requestId: meta?.requestId,
      correlationId: meta?.correlationId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    }).catch(err => this.logger.error('Audit log failed', err));
return newPincode
}catch(error){
  this.logger.error(
      { action: 'CREATE_PINCODE_ERROR', error: error.message, stack: error.stack },
      'Error while creating pincode'
    );

    await this.auditHelper.log({
      entityTypeId: 'generalPincode',
      actionDesc: 'CREATE_FAILED_EXCEPTION',
      sourceService: 'master-service',
      severity: 'ERROR',
      metadata: { error: error.message },
      ...meta,
    }).catch(err => this.logger.error('Audit log failed', err));
    throw error;
}
}




  async getPincode(id: string, meta?: any) {
    try {
      const pincode = await this.repo.findFirst<GeneralPincode>('generalPincode', {
        id,
        isDeleted: false,
      });

      if (!pincode) {
        this.logger.warn(
          { action: 'GET_PINCODE_NOT_FOUND', pincodeId: id },
          `Pincode with ID ${id} not found`
        );

        await this.auditHelper
          .log({
            entityTypeId: 'generalPincode',
            entityId: id,
            actionDesc: 'READ',
            sourceService: 'master-service',
            severity: 'WARN',
            metadata: { reason: `Pincode with ID ${id} not found` },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          })
          .catch(err => console.error('Audit log failed', err));
        return ResponseFactory.notFound(`Pincode with ID ${id} not found`);
      }
      const city = pincode.cityId
        ? await this.repo.findFirst<GeneralCity>('generalCity', {
          id: pincode.cityId,
          isDeleted: false,
        })
        : undefined;
      const district = city?.districtId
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
        id: pincode.id,
        cityId: pincode.cityId,
        pincode: pincode.pincode,
        isActive: pincode.isActive,
        isDeleted: pincode.isDeleted,
        createdAt: pincode.createdAt,
        updatedAt: pincode.updatedAt,
        city: city
          ? {
            id: city.id,
            name: city.name,
            displayName: city.displayName,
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
          }
          : null,
      };

      this.logger.info(
        { action: 'GET_PINCODE_SUCCESS', pincodeId: id },
        'Fetched pincode successfully'
      );

      await this.auditHelper
        .log({
          entityTypeId: 'generalPincode',
          entityId: id,
          actionDesc: 'READ',
          sourceService: 'master-service',
          severity: 'INFO',
          status: 'PROCESSED',
          fullAfterData: result,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch(err => console.error('Audit log failed', err));

      return result;
    } catch (error) {
      this.logger.error(
        { action: 'GET_PINCODE_ERROR', pincodeId: id, error: error.message },
        'Error fetching pincode details'
      );

      await this.auditHelper
        .log({
          entityTypeId: 'generalPincode',
          entityId: id,
          actionDesc: 'READ',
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

  async listPincode(
    page?: number,
    limit?: number,
    filters: Record<string, any> = {},
    sortBy: string = "createdAt",
    sortOrder: "asc" | "desc" = "desc",
    searchTerm?: string,
    dropdown: boolean = false
  ) {
    if (dropdown) {
      const { where, orderBy, select } = buildQueryOptions({
        entityName: "pincode",
        filters,
        sortBy,
        sortOrder,
        searchTerm,
        dropdown: true,
      });
      where.isDeleted = false;

      const items = await this.repo.findAll<GeneralPincode>("generalPincode", {
        where,
        orderBy,
        select,
      });

      return { items, total: items.length, currentPage: 0, totalPages: 0, limit: 0 };
    }

    const parsedPage = page && page > 0 ? Number(page) : 1;
    const parsedLimit = limit && limit > 0 ? Number(limit) : 10;
    const skip = (parsedPage - 1) * parsedLimit;

    const where: any = { isDeleted: false };
    if (filters.pincode) where.pincode = filters.pincode;
    if (filters.isActive !== undefined) where.isActive = filters.isActive;
    if (filters.cityId) where.cityId = filters.cityId;

    if (filters.districtId || filters.stateId || filters.countryId) {
      where.city = { isDeleted: false };
      if (filters.districtId) {
        where.city.district = { id: filters.districtId, isDeleted: false };
      }
      if (filters.stateId || filters.countryId) {
        where.city.district = where.city.district || { isDeleted: false };
        where.city.district.state = { isDeleted: false };
        if (filters.stateId) where.city.district.state.id = filters.stateId;
        if (filters.countryId) where.city.district.state.countryId = filters.countryId;
      }
    }

    if (searchTerm) {
      where.pincode = { contains: searchTerm, mode: "insensitive" };
    }

    const orderBy = { [sortBy]: sortOrder };

    const [pincodes, total] = await Promise.all([
      this.repo.findAll<GeneralPincode>("generalPincode", {
        where,
        orderBy,
        skip,
        take: parsedLimit,
      }),
      this.repo.count<GeneralPincode>("generalPincode", where),
    ]);

    const mappedItems = await Promise.all(
      pincodes.map(async (p) => {
        const city = p.cityId
          ? await this.repo.findFirst<GeneralCity>("generalCity", { id: p.cityId, isDeleted: false })
          : null;

        const district = city?.districtId
          ? await this.repo.findFirst<GeneralDistrict>("generalDistrict", { id: city.districtId, isDeleted: false })
          : null;

        const state = district?.stateId
          ? await this.repo.findFirst<GeneralState>("generalState", { id: district.stateId, isDeleted: false })
          : null;

        const country = state?.countryId
          ? await this.repo.findFirst<GeneralCountry>("generalCountry", { id: state.countryId, isDeleted: false })
          : null;

        return {
          id: p.id,
          cityId: p.cityId,
          districtId: district?.id ?? null,
          stateId: state?.id ?? null,
          countryId: country?.id ?? null,
          pincode: p.pincode,
          isActive: p.isActive,
          isDeleted: p.isDeleted,
          createdAt: p.createdAt?.toISOString() ?? null,
          updatedAt: p.updatedAt?.toISOString() ?? null,
          city: city ? { id: city.id, name: city.name, displayName: city.displayName } : null,
          district: district ? { id: district.id, name: district.name, displayName: district.displayName } : null,
          state: state ? { id: state.id, name: state.name, displayName: state.displayName } : null,
          country: country ? { id: country.id, name: country.name, displayName: country.displayName } : null,
        };
      })
    );

    return {
      items: mappedItems,
      total,
      currentPage: parsedPage,
      totalPages: Math.ceil(total / parsedLimit),
      limit: parsedLimit,
    };
  }




  async updatePincode(id: string, dto: UpdateGeneralPincodeDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<GeneralPincode>('generalPincode', {
        id,
        isDeleted: false,
      });

      if (!existing) {
        this.logger.warn({ action: 'UPDATE_PINCODE_NOT_FOUND', pincodeId: id });
        await this.auditHelper.log({
          entityTypeId: 'generalPincode',
          entityId: id,
          actionDesc: 'UPDATE_FAILED_NOT_FOUND',
          sourceService: 'master-service',
          severity: 'WARN',
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        }).catch(err => console.error('Audit log failed', err));
        return ResponseFactory.notFound(`Pincode with ID ${id} not found`);
      }
      const finalPincode = dto.pincode ?? existing.pincode;
      const finalCityId = dto.cityId ?? existing.cityId;
      if (dto.pincode && dto.pincode !== existing.pincode) {
        const duplicate = await this.repo.findFirst<GeneralPincode>('generalPincode', {
          pincode: dto.pincode,
          isDeleted: false,
        });

        if (duplicate && duplicate.id !== id) {
          this.logger.warn({ action: 'UPDATE_PINCODE_DUPLICATE', pincode: dto.pincode });
          await this.auditHelper.log({
            entityTypeId: 'generalPincode',
            entityId: id,
            actionDesc: 'UPDATE_FAILED_DUPLICATE',
            sourceService: 'master-service',
            severity: 'WARN',
            fullBeforeData: existing,
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          }).catch(err => console.error('Audit log failed', err));
          return ResponseFactory.conflict(ResponseMessages.GENERAL_PINCODE.ALREADY_EXISTS);
        }
      }
      const city = await this.repo.findFirst<GeneralCity>('generalCity', {
        id: finalCityId,
        isDeleted: false,
      });

      if (!city) {
        this.logger.warn({ action: 'UPDATE_PINCODE_INVALID_CITY', cityId: finalCityId });
        await this.auditHelper.log({
          entityTypeId: 'generalPincode',
          entityId: id,
          actionDesc: 'UPDATE_FAILED_INVALID_CITY',
          sourceService: 'master-service',
          severity: 'WARN',
          fullBeforeData: existing,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        }).catch(err => console.error('Audit log failed', err));
        return ResponseFactory.notFound(ResponseMessages.GENERAL_CITY.NOT_FOUND);
      }
      const updated = await this.repo.update<GeneralPincode, Partial<GeneralPincode>>(
        'generalPincode',
        { id },
        {
          pincode: finalPincode,
          cityId: finalCityId,
          isActive: dto.isActive ?? existing.isActive,
        }
      );
      this.logger.info({ action: 'UPDATE_PINCODE_SUCCESS', pincodeId: id }, 'Pincode updated successfully');
      await this.auditHelper.log({
        entityTypeId: 'generalPincode',
        entityId: id,
        actionDesc: 'UPDATE',
        sourceService: 'master-service',
        severity: 'INFO',
        status: 'PROCESSED',
        fullBeforeData: existing,
        fullAfterData: updated,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));
      return updated;
    } catch (error) {
      this.logger.error({ action: 'UPDATE_PINCODE_ERROR', error: error.message, pincodeId: id });
      await this.auditHelper.log({
        entityTypeId: 'generalPincode',
        entityId: id,
        actionDesc: 'UPDATE_FAILED_EXCEPTION',
        sourceService: 'master-service',
        severity: 'ERROR',
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }
  }


  async deletePincode(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids.split(',').map(id => id.trim()).filter(Boolean);

      if (idArray.length === 0) {
        return ResponseFactory.validationError([
          { code: 'INVALID_ARGUMENT', message: 'No valid IDs provided for deletion' },
        ]);
      }

      // Find existing pincodes
      const existing = await this.repo.findAll<GeneralPincode>('generalPincode', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map(p => p.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        return ResponseFactory.notFound(
          `Pincodes with IDs ${notFoundIds.join(', ')} not found or already deleted`
        );
      }

      // Soft delete all found pincodes
      await Promise.all(
        foundIds.map(id =>
          this.repo.update<GeneralPincode, Partial<GeneralPincode>>(
            'generalPincode',
            { id },
            { isDeleted: true, updatedAt: new Date() }
          )
        )
      );
    }
    catch (error) {
      this.logger.error({ action: 'DELETE_PINCODE_ERROR', error: error.message, ids });
      await this.auditHelper.log({
        entityTypeId: 'generalPincode',
        entityId: Array.isArray(ids) ? ids.join(',') : ids,
        actionDesc: 'DELETE_FAILED_EXCEPTION',
        sourceService: 'master-service',
        severity: 'ERROR',
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      }).catch(err => console.error('Audit log failed', err));

      throw error;
    }
  }

  //   async pincodeSearch(dto: SearchGeneralPincodeDto) {
  //     const { page = 1, limit = 10, search } = dto;
  //     const skip = (page - 1) * limit;
  //     const where: any = { deleted: false };

  //     if (search && search.trim() !== '') {
  //       const term = search.trim();
  //       where.OR = [
  //         { code: { contains: term, mode: 'insensitive' } },
  //       ];
  //     }

  //     const [pincodes, total] = await this.prisma.$transaction([
  //       this.prisma.generalPinCode.findMany({
  //         skip,
  //         take: limit,
  //         where,
  //         orderBy: { createdAt: 'desc' },
  //         include: { city: true, district: true, state: true, country: true },
  //       }),
  //       this.prisma.generalPinCode.count({ where }),
  //     ]);

  //     return {
  //       items: pincodes.map(p => ({
  //         id: p.id,
  //         iplCityId: p.iplCityId,
  //         iplDistrictId: p.iplDistrictId,
  //         iplStateId: p.iplStateId,
  //         iplCountryId: p.iplCountryId,
  //         cityId: p.cityId,
  //         districtId: p.districtId,
  //         stateId: p.stateId,
  //         countryId: p.countryId,
  //         pincode: p.pincode,
  //         active: p.active,
  //         createdBy: p.createdBy,
  //         updatedBy: p.updatedBy,
  //         deleted: p.deleted,
  //         city: p.city
  //           ? { id: p.city.id, name: p.city.name, displayName: p.city.displayName }
  //           : null,
  //         district: p.district
  //           ? { id: p.district.id, name: p.district.name, displayName: p.district.displayName }
  //           : null,
  //         state: p.state
  //           ? { id: p.state.id, name: p.state.name, displayName: p.state.displayName }
  //           : null,
  //         country: p.country
  //           ? { id: p.country.id, name: p.country.name, displayName: p.country.displayName }
  //           : null,
  //       })),
  //       total,
  //       page,
  //       limit,
  //       totalPages: Math.ceil(total / limit),
  //     };
  //   }
}