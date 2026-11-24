import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralPincodeDto, UpdateGeneralPincodeDto } from './dto/pincode.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { ResponseFactory } from '@app/shared';
import { GeneralCity } from '../city/interface/city.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { GeneralPincode } from './interface/pincode.interface';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';

@Injectable()
export class PincodeService {

  constructor(private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,
    @Inject('LOGGER') private readonly logger: Logger,
  ) { }

  private mapPincode(item: any) {
    return {
      id: item.id,
      cityId: item.cityId,
      pincode: item.pincode,
      taluk: item.taluk ?? null,
      isActive: item.isActive,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,

      city: item.city
        ? {
          id: item.city.id,
          name: item.city.name,
          displayName: item.city.displayName,

          district: item.city.district
            ? {
              id: item.city.district.id,
              name: item.city.district.name,
              displayName: item.city.district.displayName,

              state: item.city.district.state
                ? {
                  id: item.city.district.state.id,
                  name: item.city.district.state.name,
                  displayName: item.city.district.state.displayName,

                  country: item.city.district.state.country
                    ? {
                      id: item.city.district.state.country.id,
                      name: item.city.district.state.country.name,
                      displayName:
                        item.city.district.state.country.displayName,
                    }
                    : null,
                }
                : null,
            }
            : null,
        }
        : null,
    };
  }


  async createGeneralPincode(dto: CreateGeneralPincodeDto, meta?: any) {
    try {
      const city = await this.repo.findFirst<GeneralCity>('generalCity', {
        id: dto.cityId,
        isDeleted: false,
      });

      if (!city) {
        this.logger.warn(
          { action: 'CREATE_PINCODE_CITY_NOT_FOUND', cityId: dto.cityId },
          'City not found while creating pincode'
        );

        return ResponseFactory.notFound(
          ResponseMessages.GENERAL_CITY.NOT_FOUND);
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


        return ResponseFactory.conflict(
          ResponseMessages.GENERAL_PINCODE.ALREADY_EXISTS);
      }

      const data: Partial<GeneralPincode> = {
        cityId: dto.cityId,
        pincode: dto.pincode,
        taluk: dto.taluk,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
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
        sourceService: 'master-management-svc',
        severity: 'INFO',
        deltaData: newPincode,
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error('Audit log failed', err));
      const mappedPincode = this.mapPincode(newPincode);
      return mappedPincode;
    } catch (error) {
      this.logger.error(
        { action: 'CREATE_PINCODE_ERROR', error: error.message, stack: error.stack },
        'Error while creating pincode'
      );

      await this.auditHelper.log({
        entityTypeId: 'generalPincode',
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
      }).catch(err => this.logger.error('Audit log failed', err));
      throw error;
    }
  }

  async getPincode(id: string, meta?: any) {
    try {
      const pincode = await this.repo.findActiveById<GeneralPincode>(
        'generalPincode',
        id,
        null,
        {
          city: {
            include: {
              district: {
                include: {
                  state: {
                    include: {
                      country: true,
                    },
                  },
                },
              },
            },
          },
        }
      );
      if (!pincode) {
        this.logger.warn(
          { action: 'GET_PINCODE_NOT_FOUND', pincodeId: id },
          `Pincode with ID ${id} not found`
        );


        return ResponseFactory.notFound(`Pincode with ID ${id} not found`);
      }

      this.logger.info(
        { action: 'GET_PINCODE_SUCCESS', pincodeId: id },
        'Fetched pincode successfully'
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'generalPincode',
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'master-management-svc',
          severity: 'INFO',
          deltaData: pincode,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
          .catch(err => console.error('Audit log failed', err));
      }
      return this.mapPincode(pincode);

    } catch (error) {
      this.logger.error(
        { action: 'GET_PINCODE_ERROR', pincodeId: id, error: error.message },
        'Error fetching pincode details'
      );
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'generalPincode',
          entityId: id,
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
          .catch(err => console.error('Audit log failed', err));
      }
      throw error;
    }
  }

  async listPincode(
    page = 1,
    limit = 10,
    filters: Record<string, any> = {},
    sortBy: string = "createdAt",
    sortOrder: "asc" | "desc" = "desc",
    searchTerm?: string,
    dropdown: boolean = false
  ) {
    try {
      // ---------- DROPDOWN ----------
      if (dropdown) {
        const where: any = { isDeleted: false };

        const items = await this.repo.findAll<GeneralPincode>("generalPincode", {
          where,
          select: {
            id: true,
            pincode: true,
          },
          orderBy: { pincode: "asc" },
        });

        return { items, total: items.length, currentPage: 0, totalPages: 0, limit: 0 };
      }

      const parsedPage = Number(page) > 0 ? Number(page) : 1;
      const parsedLimit = Number(limit) > 0 ? Number(limit) : 10;
      const skip = (parsedPage - 1) * parsedLimit;

      // ---------- BASE WHERE ----------
      const where: any = {
        isDeleted: false,
      };

      if (filters.pincode) where.pincode = filters.pincode;
      if (filters.taluk) where.taluk = filters.taluk;
      if (filters.isActive !== undefined) where.isActive = filters.isActive;

      if (searchTerm) {
        where.OR = [
          { pincode: { contains: searchTerm, mode: "insensitive" } },
          { taluk: { contains: searchTerm, mode: "insensitive" } },
        ];
      }

      // ---------- RELATION FILTER ----------
      where.city = {
        isDeleted: false,
        ...(filters.cityId && { id: filters.cityId }),
        district: {
          isDeleted: false,
          ...(filters.districtId && { id: filters.districtId }),
          state: {
            isDeleted: false,
            ...(filters.stateId && { id: filters.stateId }),
            country: {
              isDeleted: false,
              ...(filters.countryId && { id: filters.countryId }),
            },
          },
        },
      };

      const orderBy = { [sortBy]: sortOrder };

      // ---------- QUERY ----------
      const [pincodes, total] = await Promise.all([
        this.repo.findAll<GeneralPincode>("generalPincode", {
          where,
          skip,
          take: parsedLimit,
          orderBy,
          include: {
            city: {
              include: {
                district: {
                  include: {
                    state: {
                      include: {
                        country: true,
                      },
                    },
                  },
                },
              },
            },
          },
        }),
        this.repo.count<GeneralPincode>("generalPincode", where),
      ]);

      return {
        items: pincodes.map(p => this.mapPincode(p)),
        total,
        currentPage: parsedPage,
        totalPages: Math.ceil(total / parsedLimit),
        limit: parsedLimit,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "LIST_PINCODE_ERROR",
          error: error.message,
          stack: error.stack,
          filters,
        },
        "Error occurred while listing general pincode"
      );
      throw error;
    }
  }


  async updatePincode(id: string, dto: UpdateGeneralPincodeDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<GeneralPincode>('generalPincode', {
        id,
        isDeleted: false,
      });

      if (!existing) {
        this.logger.warn({ action: 'UPDATE_PINCODE_NOT_FOUND', pincodeId: id });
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
          return ResponseFactory.conflict(ResponseMessages.GENERAL_PINCODE.ALREADY_EXISTS);
        }
      }
      const city = await this.repo.findFirst<GeneralCity>('generalCity', {
        id: finalCityId,
        isDeleted: false,
      });

      if (!city) {
        this.logger.warn({ action: 'UPDATE_PINCODE_INVALID_CITY', cityId: finalCityId });
        return ResponseFactory.notFound(ResponseMessages.GENERAL_CITY.NOT_FOUND);
      }
      const updated = await this.repo.update<GeneralPincode, Partial<GeneralPincode>>(
        'generalPincode',
        { id },
        {
          pincode: finalPincode,
          cityId: finalCityId,
          taluk: dto.taluk !== undefined ? dto.taluk : existing.taluk,
          isActive: dto.isActive ?? existing.isActive,
          updatedAt: new Date(),
          updatedBy: meta?.updatedBy
        }
      );
      this.logger.info({ action: 'UPDATE_PINCODE_SUCCESS', pincodeId: id }, 'Pincode updated successfully');
      await this.auditHelper.log({
        entityTypeId: 'generalPincode',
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
      }).catch(err => console.error('Audit log failed', err));
      return this.mapPincode(updated);;
    } catch (error) {
      this.logger.error({ action: 'UPDATE_PINCODE_ERROR', error: error.message, pincodeId: id });
      await this.auditHelper.log({
        entityTypeId: 'generalPincode',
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

      await this.repo.updateMany(
        'generalPincode',
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
        }
      );
      await this.auditHelper.log({
        entityTypeId: 'generalPincode',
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
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
    }
    catch (error) {
      this.logger.error({ action: 'DELETE_PINCODE_ERROR', error: error.message, ids });
      await this.auditHelper.log({
        entityTypeId: 'generalPincode',
        entityId: Array.isArray(ids) ? ids.join(',') : ids,
        actionDesc: 'DELETE',
        sourceService: 'master-management-svc',
        severity: 'ERROR',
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