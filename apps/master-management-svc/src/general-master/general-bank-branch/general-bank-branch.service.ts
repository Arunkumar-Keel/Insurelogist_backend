import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateBranchWithAddressDto } from '../../motor-master/dtos/branch-address-map.dto';
import { ResponseFactory } from '@app/shared';
import { Branch, Entity, Address, Contact } from './interface/general-bank-branch.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { ContactType } from '@app/shared/enums/master-management-svc.enums';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import type { Logger } from 'pino';

@Injectable()
export class GeneralBankBranchService {

  constructor(private readonly prisma: PrismaService,
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,

  ) { }

  async createBranchWithAddress(dto: CreateBranchWithAddressDto, meta?: any) {
    try {
      const bank = await this.repo.findFirst<any>('generalBank', {
        id: dto.branch.bankId,
        isDeleted: false,
      });

      if (!bank) {
        this.logger.warn({ bankId: dto.branch.bankId }, 'Bank not found');
        return ResponseFactory.notFound(
          ResponseMessages.BANK.NOT_FOUND
        );
      }
      const existingBranch = await this.repo.findFirst<Branch>(
        'generalBankBranch',
        {
          bankId: dto.branch.bankId,
          name: dto.branch.name,
          code: dto.branch.code,
        }
      );


      if (existingBranch) {
        this.logger.warn(
          { branchName: dto.branch.name },
          'Branch already exists',
        );
        return ResponseFactory.conflict(
          ResponseMessages.BANK.ALREADY_EXIST
        );
      }
      if (dto.address) {
        const city = await this.repo.findFirst<any>('generalCity', {
          id: dto.address.cityId,
          isDeleted: false,
        });

        if (!city) {
          return ResponseFactory.notFound(
            ResponseMessages.GENERAL_CITY.NOT_FOUND
          );
        }

        const pincode = await this.repo.findFirst<any>('generalPincode', {
          id: dto.address.pinCodeId,
          isDeleted: false,
        });

        if (!pincode) {
          return ResponseFactory.notFound(
            ResponseMessages.GENERAL_PINCODE.NOT_FOUND
          );
        }
      }
      const branch = await this.repo.create<Branch, Partial<Branch>>(
        'generalBankBranch',
        {
          bankId: dto.branch.bankId,
          name: dto.branch.name,
          code: dto.branch.code,
          isActive: dto.branch.isActive ?? true,
        }
      );
      this.logger.info(
        { branchId: branch.id },
        'Branch created successfully',
      );
      let entity = await this.repo.findFirst<Entity>('generalEntityType', {
        name: 'Branch',
      });

      entity ??= await this.repo.create<Entity, Partial<Entity>>(
        'generalEntityType',
        {
          id: branch.id,
          name: 'Branch',
          description: 'Branch entity',
          isActive: true,
        }
      );
      let address: Address | null = null;
      if (dto.address) {
        address = await this.repo.create<Address, Partial<Address>>(
          'generalAddress',
          {
            addressLine1: dto.address.addressLine1,
            addressLine2: dto.address.addressLine2 ?? undefined,
            landmark: dto.address.landmark ?? undefined,
            pincodeId: dto.address.pinCodeId,
            cityId: dto.address.cityId,
            latitude: dto.address.latitude ?? undefined,
            longitude: dto.address.longitude ?? undefined,
          }
        );
        await this.repo.create('generalAddressMapping', {
          addressId: address.id,
          entityId: branch.id,
          entityTypeId: entity.id,
        });
      }
      let contacts: Contact[] = [];
      if (dto.contacts && dto.contacts.length > 0) {
        contacts = dto.contacts.map((c) => ({
          entityTypeId: entity.id,
          entityId: branch.id,
          value: c.value,
          contactType: c.contactType ?? ContactType.other,
          primary: c.primary ?? false,
          isActive: c.isActive ?? true,
        }));

        await this.repo.createMany<Contact>('generalContact', contacts);
      }
      await this.auditHelper.log({
        entityTypeId: 'generalBankBranch',
        entityId: branch.id,
        actionDesc: 'CREATE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        deltaData: { branch, address, contacts },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));


      return { branch, address, contacts };
    } catch (error) {
      this.logger.error(
        {

          error: error.message,
          stack: error.stack,
        },
        'Branch creation failed',
      ); await this.auditHelper.log({
        entityTypeId: 'generalBankBranch',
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
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      throw error;
    }
  }

  async getBranchWithAddress(id: string, meta?: any) {
  try {
    return await this.prisma.$transaction(async (tx) => {
      const branch = await tx.generalBankBranch.findUnique({
        where: { id },
        include: {
          bank: true,
          addresses: {
            where: { isDeleted: false },
            take: 1,
            include: {
              entityType: true,
              address: {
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
                  pinCode: {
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
                  },
                },
              },
            },
          },
        },
      });

      if (!branch) {
        this.logger.warn({ id }, 'Branch not found');
        return ResponseFactory.conflict('Branch not found');
      }

      const addressMapping = branch.addresses?.[0];
      const address = addressMapping?.address ?? null;
      const entityType = addressMapping?.entityType ?? null;

      const contacts = await tx.generalContact.findMany({
        where: {
          entityId: id,
          entityTypeId: entityType?.id,
          isDeleted: false,
        },
      });

      const result = {
        branch: {
          id: branch.id,
          name: branch.name,
          code: branch.code,
          isActive: branch.isActive,
          isDeleted: branch.isDeleted,
          createdBy: branch.createdBy,
          updatedBy: branch.updatedBy,
          createdAt: branch.createdAt,
          updatedAt: branch.updatedAt,
          bank: branch.bank
            ? {
                id: branch.bank.id,
                name: branch.bank.name,
                isActive: branch.bank.isActive,
                isDeleted: branch.bank.isDeleted,
              }
            : null,
        },

        address: address
          ? {
              id: address.id,
              addressLine1: address.addressLine1,
              addressLine2: address.addressLine2,
              landmark: address.landmark,
              pinCodeId: address.pincodeId,
              cityId: address.cityId,
              latitude: address.latitude,
              longitude: address.longitude,
              createdBy: address.createdBy,
              updatedBy: address.updatedBy,

              city: address.city
                ? {
                    id: address.city.id,
                    name: address.city.name,
                    displayName: address.city.displayName,
                    district: address.city.district
                      ? {
                          id: address.city.district.id,
                          name: address.city.district.name,
                          displayName:
                            address.city.district.displayName,
                          state: address.city.district.state
                            ? {
                                id: address.city.district.state.id,
                                name: address.city.district.state.name,
                                displayName:
                                  address.city.district.state.displayName,
                                country:
                                  address.city.district.state.country
                                    ? {
                                        id: address.city.district.state.country.id,
                                        name: address.city.district.state.country.name,
                                        displayName:
                                          address.city.district.state.country.displayName,
                                      }
                                    : null,
                              }
                            : null,
                        }
                      : null,
                  }
                : null,

              pinCode: address.pinCode
                ? {
                    id: address.pinCode.id,
                    code: address?.pinCode?.pincode,
                    city: address.pinCode.city
                      ? {
                          id: address.pinCode.city.id,
                          name: address.pinCode.city.name,
                          displayName:
                            address.pinCode.city.displayName,
                          district: address.pinCode.city.district
                            ? {
                                id: address.pinCode.city.district.id,
                                name: address.pinCode.city.district.name,
                                displayName:
                                  address.pinCode.city.district.displayName,
                                state:
                                  address.pinCode.city.district.state
                                    ? {
                                        id: address.pinCode.city.district.state.id,
                                        name: address.pinCode.city.district.state.name,
                                        displayName:
                                          address.pinCode.city.district.state.displayName,
                                        country:
                                          address.pinCode.city.district.state.country
                                            ? {
                                                id: address.pinCode.city.district.state.country.id,
                                                name: address.pinCode.city.district.state.country.name,
                                                displayName:
                                                  address.pinCode.city.district.state.country.displayName,
                                              }
                                            : null,
                                      }
                                    : null,
                              }
                            : null,
                        }
                      : null,
                  }
                : null,
            }
          : null,

        contacts: contacts.map((c) => ({
          id: c.id,
          contactType: c.contactType,
          value: c.value,
          primary: c.primary,
          isActive: c.isActive,
          createdBy: c.createdBy,
          updatedBy: c.updatedBy,
        })),
      };

      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: 'generalBankBranch',
            entityId: id,
            actionDesc: 'VIEW',
            sourceService: 'master-management-svc',
            severity: 'INFO',
            deltaData: result,
            requestId: meta.requestId,
            correlationId: meta.correlationId,
            ipAddress: meta.ipAddress,
            userAgent: meta.userAgent,
            performedByName: meta.username,
            performedBy: meta.createdBy,
            eventCategory: 'DOMAIN',
          })
          .catch((err) =>
            this.logger.error({
              action: 'AUDIT_LOG_FAILED',
              error: err.message,
            }),
          );
      }

      this.logger.info({ id }, 'Branch fetched successfully');
      return result;
    });
  } catch (error) {
    this.logger.error(
      { id, error: error.message, stack: error.stack },
      'Failed to fetch branch',
    );
    throw error;
  }
}


  async updateBranch(dto: any, meta?: any) {
    try {
      const payload = dto.branchWithAddress ?? dto;

      const branchId = payload.branch?.id;

      if (!branchId) {
        this.logger.warn('Branch ID missing');
        return ResponseFactory.badRequest('Branch id is required');
      }

      const existingBranch = await this.repo.findFirst<Branch>(
        'generalBankBranch',
        { id: branchId, isDeleted: false }
      );

      if (!existingBranch) {
        this.logger.warn({ branchId }, 'Branch not found');
        return ResponseFactory.notFound(
          ResponseMessages.BANK.BRANCH
        );
      }

      if (payload.branch?.bankId) {
        const bank = await this.repo.findFirst<any>('generalBank', {
          id: payload.branch.bankId,
          isDeleted: false,
        });

        if (!bank) {
          return ResponseFactory.notFound(
            ResponseMessages.BANK.NOT_FOUND
          );
        }
      }

      if (payload.address) {
        if (payload.address.cityId) {
          const city = await this.repo.findFirst<any>('generalCity', {
            id: payload.address.cityId,
            isDeleted: false,
          });

          if (!city) {
            return ResponseFactory.notFound(
              ResponseMessages.GENERAL_CITY.NOT_FOUND
            );
          }
        }

        if (payload.address.pinCodeId) {
          const pincode = await this.repo.findFirst<any>('generalPincode', {
            id: payload.address.pinCodeId,
            isDeleted: false,
          });

          if (!pincode) {
            return ResponseFactory.notFound(
              ResponseMessages.GENERAL_PINCODE.NOT_FOUND
            );
          }
        }
      }

      const updatedBranch = await this.repo.update<Branch, Partial<Branch>>(
        'generalBankBranch',
        { id: branchId },
        {
          bankId: payload.branch?.bankId ?? existingBranch.bankId,
          name: payload.branch?.name ?? existingBranch.name,
          code: payload.branch?.code ?? existingBranch.code,
          isActive: payload.branch?.isActive ?? existingBranch.isActive,
          updatedAt: new Date(),
        }
      );

      let entity = await this.repo.findFirst<Entity>('generalEntityType', {
        name: 'Branch',
      });

      entity ??= await this.repo.create<Entity, Partial<Entity>>(
        'generalEntityType',
        {
          name: 'Branch',
          description: 'Branch entity',
          isActive: true,
        }
      );


      let updatedAddress: Address | null = null;

      if (payload.address) {
        if (payload.address.id) {
          updatedAddress = await this.repo.update<Address, Partial<Address>>(
            'generalAddress',
            { id: payload.address.id },
            {
              addressLine1: payload.address.addressLine1,
              addressLine2: payload.address.addressLine2 ?? undefined,
              landmark: payload.address.landmark ?? undefined,
              cityId: payload.address.cityId,
              pincodeId: payload.address.pinCodeId,
              latitude: payload.address.latitude ?? undefined,
              longitude: payload.address.longitude ?? undefined,
              updatedAt: new Date(),
            }
          );
        } else {
          updatedAddress = await this.repo.create<Address, Partial<Address>>(
            'generalAddress',
            {
              addressLine1: payload.address.addressLine1,
              addressLine2: payload.address.addressLine2 ?? undefined,
              landmark: payload.address.landmark ?? undefined,
              cityId: payload.address.cityId,
              pincodeId: payload.address.pinCodeId,
              latitude: payload.address.latitude ?? undefined,
              longitude: payload.address.longitude ?? undefined,
            }
          );

          await this.repo.create('generalAddressMapping', {
            addressId: updatedAddress.id,
            entityId: branchId,
            entityTypeId: entity.id,
          });
        }
      }


      const updatedContacts: Contact[] = [];

      if (payload.contacts?.length) {
        for (const c of payload.contacts) {

          const existingContact = await this.repo.findFirst<Contact>(
            'generalContact',
            {
              entityId: branchId,
              entityTypeId: entity.id,
              contactType: c.contactType,
              value: c.value,
              isDeleted: false,
            }
          );
          if (existingContact) {
            return ResponseFactory.conflict(ResponseMessages.BANK.BRANCH_CONTACT_ALREADY_EXIST)
          }
          if (c.primary === true) {
            await this.repo.updateMany(
              'generalContact',
              {
                entityId: branchId,
                entityTypeId: entity.id,
                contactType: c.contactType,
                primary: true,
              },
              { primary: false }
            );
          }


          if (payload.contacts?.length) {
            for (const c of payload.contacts) {

              if (c.primary === true) {
                await this.repo.updateMany(
                  'generalContact',
                  {
                    entityId: branchId,
                    entityTypeId: entity.id,
                    contactType: c.contactType,
                    primary: true,
                  },
                  { primary: false }
                );
              }

              const existingContact = await this.repo.findFirst<Contact>(
                'generalContact',
                {
                  entityId: branchId,
                  entityTypeId: entity.id,
                  contactType: c.contactType,
                  value: c.value,
                  isDeleted: false,
                }
              );

              let contact: Contact;

              if (existingContact) {
                contact = await this.repo.update<Contact, Partial<Contact>>(
                  'generalContact',
                  { id: existingContact.id },
                  {
                    primary: c.primary ?? existingContact.primary,
                    isActive: c.isActive ?? true,
                    updatedAt: new Date(),
                  }
                );
              } else {
                contact = await this.repo.create<Contact, Partial<Contact>>(
                  'generalContact',
                  {
                    entityId: branchId,
                    entityTypeId: entity.id,
                    value: c.value,
                    contactType: c.contactType,
                    primary: c.primary ?? false,
                    isActive: true,
                  }
                );
              }
              updatedContacts.push(contact);
            }
          }
        }
      }
      await this.auditHelper.log({
        entityTypeId: 'generalBankBranch',
        entityId: updatedBranch.id,
        actionDesc: 'UPDATE',
        sourceService: 'master-management-svc',
        severity: 'INFO',
        deltaData: {
          branch: updatedBranch,
          address: updatedAddress,
          contacts: updatedContacts,
        },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      this.logger.info(
        { branchId },
        'Branch updated successfully',
      );
      return {
        branch: updatedBranch,
        address: updatedAddress,
        contacts: updatedContacts,
      };

    } catch (error) {
      this.logger.error(
        { error: error.message, stack: error.stack },
        'Branch update failed',
      );
      await this.auditHelper.log({
        entityTypeId: 'generalBankBranch',
        entityId: dto.id,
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
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      console.error('Branch update failed:', error);
      throw error;
    }
  }

 async listBranch(filters: {
  page: number;
  limit: number;
  searchTerm?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  isActive?: boolean;
  deleted?: boolean;
  bankId?: string;
  entityTypeId?: string;
  pincodeId?: string;
  cityId?: string;
  dropdown?: boolean;
}) {
  try {
    const {
      page,
      limit,
      searchTerm,
      sortBy,
      sortOrder,
      isActive,
      bankId,
      entityTypeId,
      pincodeId,
      cityId,
      dropdown = false,
    } = filters;

    const { where, orderBy, take, skip } = buildQueryOptions({
      entityName: 'generalbankbranch',
      filters: {
        ...(bankId ? { bankId } : {}),
        ...(isActive != null ? { isActive } : {}),
      },
      searchTerm,
      sortBy,
      sortOrder,
      page,
      limit,
      dropdown,
    });

    /* ---------- DROPDOWN ---------- */
    if (dropdown) {
      const branches = await this.prisma.generalBankBranch.findMany({
        where,
        skip,
        take,
        orderBy,
        select: {
          id: true,
          name: true,
          code: true,
          isActive: true,
          bank: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      const totalItems = await this.prisma.generalBankBranch.count({ where });

      return {
        data: {
          items: branches.map((branch) => ({
            branch: {
              id: branch.id,
              name: branch.name,
              code: branch.code,
              isActive: branch.isActive,
              bank: branch.bank,
            },
          })),
          totalItems,
          currentPage: page,
          totalPages: Math.ceil(totalItems / limit),
        },
      };
    }

    /* ---------- ADDRESS FILTER ---------- */
    const addressFilters: any = { isDeleted: false };

    if (entityTypeId) addressFilters.entityTypeId = entityTypeId;
    if (pincodeId || cityId) {
      addressFilters.address = {
        ...(pincodeId ? { pincodeId } : {}),
        ...(cityId ? { cityId } : {}),
      };
    }

    if (Object.keys(addressFilters).length > 1) {
      where.addresses = { some: addressFilters };
    }

    /* ---------- MAIN QUERY ---------- */
    const branches = await this.prisma.generalBankBranch.findMany({
      where,
      skip,
      take,
      orderBy,
      include: {
        bank: true,
        addresses: {
          where: {
            isDeleted: false,
            ...(entityTypeId ? { entityTypeId } : {}),
            address: {
              ...(pincodeId ? { pincodeId } : {}),
              ...(cityId ? { cityId } : {}),
            },
          },
          include: {
            entityType: true,
            address: {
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
                pinCode: {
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
                },
              },
            },
          },
        },
      },
    });

    const totalItems = await this.prisma.generalBankBranch.count({ where });

    /* ---------- CONTACTS ---------- */
    const entityType = await this.prisma.generalEntityType.findFirst({
      where: { name: 'Branch', isDeleted: false },
    });

    let contactsByBranch: Record<string, any[]> = {};
    const branchIds = branches.map((b) => b.id);

    if (entityType) {
      const contacts = await this.prisma.generalContact.findMany({
        where: {
          entityTypeId: entityType.id,
          entityId: { in: branchIds },
          isDeleted: false,
        },
      });

      contactsByBranch = contacts.reduce((acc, c) => {
        (acc[c.entityId] ||= []).push(c);
        return acc;
      }, {} as Record<string, any[]>);
    }

    /* ---------- RESPONSE MAPPING ---------- */
    const items = branches.map((branch) => {
      const address = branch.addresses?.[0]?.address;
      const branchContacts = contactsByBranch[branch.id] || [];

      return {
        branch: {
          id: branch.id,
          bankId: branch.bankId,
          name: branch.name,
          code: branch.code,
          isActive: branch.isActive,
          isDeleted: branch.isDeleted,
          createdAt: branch.createdAt,
          updatedAt: branch.updatedAt,
          bank: branch.bank
            ? { id: branch.bank.id, name: branch.bank.name }
            : null,
        },

        address: address
          ? {
              id: address.id,
              addressLine1: address.addressLine1,
              addressLine2: address.addressLine2,
              landmark: address.landmark,
              pinCodeId: address.pincodeId,
              cityId: address.cityId,
              latitude: address.latitude,
              longitude: address.longitude,

              city: address.city
                ? {
                    id: address.city.id,
                    name: address.city.name,
                    displayName: address.city.displayName,
                    district: address.city.district
                      ? {
                          id: address.city.district.id,
                          name: address.city.district.name,
                          displayName:
                            address.city.district.displayName,
                          state: address.city.district.state
                            ? {
                                id: address.city.district.state.id,
                                name: address.city.district.state.name,
                                displayName:
                                  address.city.district.state.displayName,
                                country:
                                  address.city.district.state.country
                                    ? {
                                        id: address.city.district.state.country.id,
                                        name: address.city.district.state.country.name,
                                        displayName:
                                          address.city.district.state.country.displayName,
                                      }
                                    : null,
                              }
                            : null,
                        }
                      : null,
                  }
                : null,

              pinCode: address.pinCode
                ? {
                    id: address.pinCode.id,
                    code: address.pinCode.pincode,
                    city: address.pinCode.city
                      ? {
                          id: address.pinCode.city.id,
                          name: address.pinCode.city.name,
                          displayName:
                            address.pinCode.city.displayName,
                        }
                      : null,
                  }
                : null,
            }
          : null,

        contacts: branchContacts.map((c) => ({
          id: c.id,
          contactType: c.contactType,
          value: c.value,
          primary: c.primary,
          isActive: c.isActive,
        })),
      };
    });

    return {
      data: {
        items,
        totalItems,
        currentPage: page,
        totalPages: Math.ceil(totalItems / limit),
      },
    };
  } catch (error) {
    this.logger.error(
      {
        action: 'LIST_BRANCH_ERROR',
        error: error.message,
        stack: error.stack,
        filters,
      },
      'Error occurred while listing Branch',
    );
    throw error;
  }
}


  async deleteBranch(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids.split(',').map(id => id.trim()).filter(Boolean);

      if (idArray.length === 0) {
        return ResponseFactory.validationError([
          { code: 'INVALID_ARGUMENT', message: 'No valid IDs provided for deletion' },
        ]);
      }

      const existingBranches = await this.prisma.generalBankBranch.findMany({
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existingBranches.map(b => b.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        return ResponseFactory.notFound(
          `Branches with IDs ${notFoundIds.join(', ')} not found or already deleted`
        );
      }

      const mappings = await this.prisma.generalAddressMapping.findMany({
        where: { entityId: { in: foundIds }, isDeleted: false },
        include: { address: true },
      });

      const tx: any[] = [];

      tx.push(
        ...foundIds.map(id =>
          this.prisma.generalBankBranch.update({
            where: { id },
            data: { isDeleted: true, updatedAt: new Date() },
          })
        )
      );

      mappings.forEach(mapping => {
        tx.push(
          this.prisma.generalAddressMapping.update({
            where: { id: mapping.id },
            data: { isDeleted: true, updatedAt: new Date() },
          })
        );

        if (mapping.address) {
          tx.push(
            this.prisma.generalAddress.update({
              where: { id: mapping.address.id },
              data: { isDeleted: true, updatedAt: new Date() },
            })
          );
        }
      });

      await this.prisma.$transaction(tx);
      await this.auditHelper.log({
        entityTypeId: 'generalBankBranch',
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
      this.logger.info(
        { deletedIds: idArray },
        'Branch deleted successfully',
      );
      return { message: `Branches, their mappings, and addresses have been deleted.` };
    }
    catch (error) {
      this.logger.error(
        { action: 'DELETE_BRANCH_WITH_ADDRESS_ERROR', ids, error: error.message, stack: error.stack },
        'Error occurred while deleting addons'
      );

      await this.auditHelper.log({
        entityTypeId: 'generalBankBranch',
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
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      throw error;
    }
  }

}
