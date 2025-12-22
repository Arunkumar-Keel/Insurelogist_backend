import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma-service/prisma.service';
import { ResponseFactory } from '@app/shared';
import { KeyValueStore } from '../key-value-store/interface/key-value-store.interface';
import { DynamicGrpcValidationService } from '@app/shared/grpc/dynamic-grpc-validation.service';
import { buildQueryOptions, DROPDOWN_FIELDS } from '@app/shared/utils/query-utils';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';
import { safe } from '@app/shared/utils/safe-execute';

@Injectable()
export class LeadService {
  private readonly repo: RepositoryService;

  constructor(private readonly prisma: PrismaService, private readonly grpcValidator: DynamicGrpcValidationService, private readonly httpService: HttpService
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async getPospData(pospId?: string, token?: string) {
  if (!pospId) return null;

  const url = `${process.env.POSP_API_URL}/${pospId}/`;
  try {
    const response = await lastValueFrom(
      this.httpService.get(url, {
        headers: token ? { Authorization: token } : undefined,
      }),
    );
    return response?.data?.data ?? null;
  } catch (error) {
    return null;
  }
}

  async validatePospId(pospId?: string, token?: string) {
    if (!pospId) return;

    const url = `${process.env.POSP_API_URL}/${pospId}/`;
    try {
      const response = await lastValueFrom(
        this.httpService.get(url, {
          headers: token
            ? { Authorization: token }
            : undefined,
        }),
      );
      const posp = response?.data?.data;
      if (!posp?.id) {
        return ResponseFactory.notFound(`POSP ID ${pospId} not found`);
      }

      return response.data;
    } catch (error) {
      throw ResponseFactory.badRequest(
        `Failed to validate POSP ID ${pospId}`,
      );
    }
  }


  async createLead(dto: any, meta?: any) {
    try {
      if (dto.pospId) {
        await this.validatePospId(dto.pospId, dto.authToken);
      }

      let statusId = dto.statusId;
      let sourceTypeId = dto.sourceTypeId;

      if (!sourceTypeId) {
        const qrKv = await this.repo.findFirst<KeyValueStore>('keyValueStore', { code: 'QR', isDeleted: false });
        if (!qrKv) {
          return ResponseFactory.notFound('Default QR key value not found');
        }
        sourceTypeId = qrKv.id;
      }

      if (!statusId) {
        const statusKv = await this.repo.findFirst<KeyValueStore>('keyValueStore', { code: 'NEW', isDeleted: false });
        if (!statusKv) {
          return ResponseFactory.notFound('Default Status key value not found');
        }
        statusId = statusKv.id;
      }

      const [disposition, status, sourceType] = await Promise.all([
        this.repo.findFirst<KeyValueStore>('keyValueStore', { id: dto.dispositionId }),
        this.repo.findFirst<KeyValueStore>('keyValueStore', { id: statusId }),
        this.repo.findFirst<KeyValueStore>('keyValueStore', { id: sourceTypeId }),
      ]);

      if (!disposition) return ResponseFactory.notFound("Disposition not found");
      if (!status) return ResponseFactory.notFound("Status not found");
      if (!sourceType) return ResponseFactory.notFound("SourceType not found");

      if (dto.gProductId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gProductId },
          "general Key Value Store",
          { returnData: false }
        );
      }

      if (dto.gSubProductId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gSubProductId },
          "general Key Value Store",
          { returnData: false }
        );
      }

      if (dto.addresses && dto.addresses.length > 0) {
        for (const addr of dto.addresses) {
          const checks: Promise<any>[] = [];

          if (addr.gCityId) {
            checks.push(
              this.grpcValidator.verify(
                'masters',
                'GetGeneralCity',
                { id: addr.gCityId },
                'general city',
                { returnData: false }
              )
            );
          }

          if (addr.gPincodeId) {
            checks.push(
              this.grpcValidator.verify(
                'masters',
                'GetGeneralPincode',
                { id: addr.gPincodeId },
                'general pincode',
                { returnData: false }
              )
            );
          }

          await Promise.all(checks);
        }
      }

      const lead = await this.repo.create<{ id: string }, any>('lead', {
        firstName: dto.firstName,
        lastName: dto.lastName,
        dateOfBirth: dto.dateOfBirth ? new Date(`${dto.dateOfBirth}T00:00:00.000Z`) : null,
        sourceTypeId,
        pospId: dto.pospId,
        statusId,
        gProductId: dto.gProductId,
        gSubProductId: dto.gSubProductId,
        dispositionId: dto.dispositionId ?? null,
        remarks: dto.remarks ?? null,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy
      });

      let entity = await this.repo.findFirst<any>('entityType', { name: 'Lead' });
      if (!entity) {
        entity = await this.repo.create<any, any>('entityType', {
          name: 'Lead',
          code: 'Lead',
          description: 'Lead entity',
          isActive: true,
        });
      }
      const entityTypeId: string = entity.id;

      let addressResults: any[] = [];
      if (dto.addresses && dto.addresses.length > 0) {
        for (const addr of dto.addresses) {
          const result = await this.repo.create<{ id: string }, any>('address', {
            addressLine1: addr.addressLine1,
            addressLine2: addr.addressLine2 ?? null,
            landmark: addr.landmark ?? null,
            gPincodeId: addr.gPincodeId,
            gCityId: addr.gCityId,
            latitude: parseFloat(addr.latitude),
            longitude: parseFloat(addr.longitude),
            createdBy: meta?.createdBy

          });

          await this.repo.create('addressMapping', {
            addressId: result.id,
            entityId: lead.id,
            entityTypeId: entityTypeId,
            createdBy: meta?.createdBy

          });

          addressResults.push(result);
        }
      }
      let contacts: any[] = [];
      if (dto.contacts && dto.contacts.length > 0) {
        contacts = dto.contacts.map((c) => ({
          entityTypeId,
          entityId: lead.id,
          value: c.value,
          contactType: c.contactType,
          primary: c.primary ?? false,
          isActive: c.isActive ?? true,
          createdBy: meta?.createdBy

        }));

        await this.repo.createMany('contact', contacts);
      }

      return {
        ...lead,
        sourceType,
        status,
        contacts
      };
    } catch (error) {
      console.error('Lead creation failed:', error);
      throw error;
    }
  }


 async createLeadNew(dto: any, meta?: any) {
    try {
     

      let statusId = dto.statusId;
      let sourceTypeId = dto.sourceTypeId;

      if (!sourceTypeId) {
        const qrKv = await this.repo.findFirst<KeyValueStore>('keyValueStore', { code: 'QR', isDeleted: false });
        if (!qrKv) {
          return ResponseFactory.notFound('Default QR key value not found');
        }
        sourceTypeId = qrKv.id;
      }

      if (!statusId) {
        const statusKv = await this.repo.findFirst<KeyValueStore>('keyValueStore', { code: 'NEW', isDeleted: false });
        if (!statusKv) {
          return ResponseFactory.notFound('Default Status key value not found');
        }
        statusId = statusKv.id;
      }

      const [disposition, status, sourceType] = await Promise.all([
        this.repo.findFirst<KeyValueStore>('keyValueStore', { id: dto.dispositionId }),
        this.repo.findFirst<KeyValueStore>('keyValueStore', { id: statusId }),
        this.repo.findFirst<KeyValueStore>('keyValueStore', { id: sourceTypeId }),
      ]);

      if (!disposition) return ResponseFactory.notFound("Disposition not found");
      if (!status) return ResponseFactory.notFound("Status not found");
      if (!sourceType) return ResponseFactory.notFound("SourceType not found");

      if (dto.gProductId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gProductId },
          "general Key Value Store",
          { returnData: false }
        );
      }

      if (dto.gSubProductId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gSubProductId },
          "general Key Value Store",
          { returnData: false }
        );
      }

      if (dto.addresses && dto.addresses.length > 0) {
        for (const addr of dto.addresses) {
          const checks: Promise<any>[] = [];

          if (addr.gCityId) {
            checks.push(
              this.grpcValidator.verify(
                'masters',
                'GetGeneralCity',
                { id: addr.gCityId },
                'general city',
                { returnData: false }
              )
            );
          }

          if (addr.gPincodeId) {
            checks.push(
              this.grpcValidator.verify(
                'masters',
                'GetGeneralPincode',
                { id: addr.gPincodeId },
                'general pincode',
                { returnData: false }
              )
            );
          }

          await Promise.all(checks);
        }
      }

      const lead = await this.repo.create<{ id: string }, any>('lead', {
        firstName: dto.firstName,
        lastName: dto.lastName,
        dateOfBirth: dto.dateOfBirth ? new Date(`${dto.dateOfBirth}T00:00:00.000Z`) : null,
        sourceTypeId,
        pospId: dto.pospId,
        statusId,
        gProductId: dto.gProductId,
        gSubProductId: dto.gSubProductId,
        dispositionId: dto.dispositionId ?? null,
        remarks: dto.remarks ?? null,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy
      });

      let entity = await this.repo.findFirst<any>('entityType', { name: 'Lead' });
      if (!entity) {
        entity = await this.repo.create<any, any>('entityType', {
          name: 'Lead',
          code: 'Lead',
          description: 'Lead entity',
          isActive: true,
        });
      }
      const entityTypeId: string = entity.id;

      let addressResults: any[] = [];
      if (dto.addresses && dto.addresses.length > 0) {
        for (const addr of dto.addresses) {
          const result = await this.repo.create<{ id: string }, any>('address', {
            addressLine1: addr.addressLine1,
            addressLine2: addr.addressLine2 ?? null,
            landmark: addr.landmark ?? null,
            gPincodeId: addr.gPincodeId,
            gCityId: addr.gCityId,
            latitude: parseFloat(addr.latitude),
            longitude: parseFloat(addr.longitude),
            createdBy: meta?.createdBy

          });

          await this.repo.create('addressMapping', {
            addressId: result.id,
            entityId: lead.id,
            entityTypeId: entityTypeId,
            createdBy: meta?.createdBy

          });

          addressResults.push(result);
        }
      }
      let contacts: any[] = [];
      if (dto.contacts && dto.contacts.length > 0) {
        contacts = dto.contacts.map((c) => ({
          entityTypeId,
          entityId: lead.id,
          value: c.value,
          contactType: c.contactType,
          primary: c.primary ?? false,
          isActive: c.isActive ?? true,
          createdBy: meta?.createdBy

        }));

        await this.repo.createMany('contact', contacts);
      }

      return {
        ...lead,
        sourceType,
        status,
        contacts
      };
    } catch (error) {
      console.error('Lead creation failed:', error);
      throw error;
    }
  }



  async updateLead(id: string, dto: any,meta?:any) {
    try {

      const existingLead = await this.repo.findFirst<any>('lead', {
        id,
        isDeleted: false,
      });

      if (!existingLead) {
        return ResponseFactory.notFound('Lead not found');
      }

      if (dto.pospId) {
        await this.validatePospId(dto.pospId, dto.authToken);
      }
      if (dto.dispositionId) {
        const disposition = await this.repo.findFirst('keyValueStore', {
          id: dto.dispositionId,
          isDeleted: false,
        });
        if (!disposition) return ResponseFactory.notFound('Disposition not found');
      }

      if (dto.statusId) {
        const status = await this.repo.findFirst('keyValueStore', {
          id: dto.statusId,
          isDeleted: false,
        });
        if (!status) return ResponseFactory.notFound('Status not found');
      }

      if (dto.sourceTypeId) {
        const sourceType = await this.repo.findFirst('keyValueStore', {
          id: dto.sourceTypeId,
          isDeleted: false,
        });
        if (!sourceType) return ResponseFactory.notFound('Source Type not found');
      }


      if (dto.addresses?.length) {
        for (const addr of dto.addresses) {
          if (addr.gCityId) {
            await this.grpcValidator.verify(
              'masters',
              'GetGeneralCity',
              { id: addr.gCityId },
              'general city',
              { returnData: false },
            );
          }

          if (addr.gPincodeId) {
            await this.grpcValidator.verify(
              'masters',
              'GetGeneralPincode',
              { id: addr.gPincodeId },
              'general pincode',
              { returnData: false },
            );
          }
        }
      }


      const updatedLead = await this.repo.update('lead', { id }, {
        firstName: dto.firstName ?? existingLead.firstName,
        lastName: dto.lastName ?? existingLead.lastName,
        dateOfBirth: dto.dateOfBirth
          ? new Date(`${dto.dateOfBirth}T00:00:00.000Z`)
          : existingLead.dateOfBirth,
        sourceTypeId: dto.sourceTypeId ?? existingLead.sourceTypeId,
        pospId: dto.pospId ?? existingLead.pospId,
        statusId: dto.statusId ?? existingLead.statusId,
        gProductId: dto.gProductId ?? existingLead.gProductId,
        gSubProductId: dto.gSubProductId ?? existingLead.gSubProductId,
        dispositionId: dto.dispositionId ?? existingLead.dispositionId,
        remarks: dto.remarks ?? existingLead.remarks,
        isActive: dto.isActive ?? existingLead.isActive,
        updatedAt: new Date(),
        updatedBy:meta?.createdBy
      });


      const updatedAddresses: any[] = [];
      const entityType = await this.repo.findFirst<any>('entityType', {
        name: 'Lead',
      });

      if (!entityType) {
        return ResponseFactory.notFound('EntityType Lead not found');
      }

      const entityTypeId = entityType.id;

      if (dto.addresses?.length) {
        for (const addr of dto.addresses) {
          let address;

          if (addr.id) {
            address = await this.repo.update('address', { id: addr.id }, {
              addressLine1: addr.addressLine1,
              addressLine2: addr.addressLine2 ?? null,
              landmark: addr.landmark ?? null,
              gPincodeId: addr.gPincodeId,
              gCityId: addr.gCityId,
              latitude: parseFloat(addr.latitude ?? '0'),
              longitude: parseFloat(addr.longitude ?? '0'),
              updatedAt: new Date(),
              updatedBy:meta?.createdBy

            });
          } else {
            address = await this.repo.create('address', {
              addressLine1: addr.addressLine1,
              addressLine2: addr.addressLine2 ?? null,
              landmark: addr.landmark ?? null,
              gPincodeId: addr.gPincodeId,
              gCityId: addr.gCityId,
              latitude: parseFloat(addr.latitude ?? '0'),
              longitude: parseFloat(addr.longitude ?? '0'),
              leadId: id,
              updatedBy:meta?.createdBy

            });
          }

          updatedAddresses.push(address);
        }
      }

      const updatedContacts: any[] = [];

      if (dto.contacts?.length) {
        for (const c of dto.contacts) {
          let contact;

          if (c.id) {
            // UPDATE
            contact = await this.repo.update('contact', { id: c.id }, {
              value: c.value,
              contactType: c.contactType,
              primary: c.primary ?? false,
              isActive: c.isActive ?? true,
              updatedAt: new Date(),
              updatedBy:meta?.createdBy

            });
          } else {
            contact = await this.repo.create('contact', {
              entityId: id,
              entityTypeId,
              value: c.value,
              contactType: c.contactType,
              primary: c.primary ?? false,
              isActive: c.isActive ?? true,
            });
          }

          updatedContacts.push(contact);
        }
      }
      return {
        ...updatedLead,
        ...updatedAddresses,
        ...updatedContacts,
      };

    } catch (error) {
      console.error('Lead update failed:', error);
      throw error;
    }
  }


 async getLead(id: string, meta?: any) {
  try {
    const lead = await this.repo.findFirst<any>('lead', {
      id,
      isDeleted: false,
    });

    if (!lead) {
      return ResponseFactory.notFound('Lead not found');
    }

    const posps = lead.pospId
      ? await this.getPospData(lead.pospId, meta?.authorization)
      : null;
      let posp= {id:posps.id,code: posps.code,
      name: [posps.first_name, posps.last_name].filter(Boolean).join(' '),
      email: posps.email,
      mobile: posps.mobile,}
    const [sourceType, status] = await Promise.all([
      lead.sourceTypeId
        ? this.repo.findFirst<any>('keyValueStore', { id: lead.sourceTypeId, isDeleted: false })
        : null,
      lead.statusId
        ? this.repo.findFirst<any>('keyValueStore', { id: lead.statusId, isDeleted: false })
        : null,
    ]);

    const [gProduct, gSubProduct] = await Promise.all([
      lead.gProductId
        ? safe(
          this.grpcValidator.verify(
            'masters',
            'GetGeneralKeyValueStore',
            { id: lead.gProductId },
            'product',
            { returnData: true },
          ),
        )
        : null,
      lead.gSubProductId
        ? safe(
          this.grpcValidator.verify(
            'masters',
            'GetGeneralKeyValueStore',
            { id: lead.gSubProductId },
            'product',
            { returnData: true },
          ),
        )
        : null,
    ]);

    if (!gProduct || !gSubProduct) {
      return ResponseFactory.notFound('Lead not found');
    }

    const entity = await this.repo.findFirst<any>('entityType', { name: 'Lead' });
    let addresses: any[] = [];

    if (entity) {
      const addressMappings = await this.repo.findAll<any>('addressMapping', {
        where: { entityId: id, entityTypeId: entity.id, isDeleted: false },
      });

      addresses = await Promise.all(addressMappings.map(async mapping => {
        const addr = await this.repo.findFirst<any>('address', { id: mapping.addressId, isDeleted: false });
        if (!addr) return null;

        const [gCity, gPincode] = await Promise.all([
          addr.gCityId
            ? this.grpcValidator.verify('masters', 'GetGeneralCity', { id: addr.gCityId }, 'city', { returnData: true })
            : null,
          addr.gPincodeId
            ? this.grpcValidator.verify('masters', 'GetGeneralPincode', { id: addr.gPincodeId }, 'pincode', { returnData: true })
            : null,
        ]);
        if (!gCity || !gPincode) return null;
        return {
          id: addr.id,
          addressLine1: addr.addressLine1,
          addressLine2: addr.addressLine2,
          landmark: addr.landmark,
          latitude: addr.latitude,
          longitude: addr.longitude,
          gCity,
          gPincode,
          isActive: addr.isActive,
          posp
        };
      }));

      addresses = addresses.filter(Boolean);
    }

    // Fetch contacts
    const contacts = entity
      ? await this.repo.findAll<any>('contact', {
          where: { entityId: id, entityTypeId: entity.id, isDeleted: false },
        })
      : [];

    // Return combined result with POSP data
    return {
      id: lead.id,
      firstName: lead.firstName,
      lastName: lead.lastName,
      dateOfBirth: lead.dateOfBirth,
      pospId: lead.pospId,
      posp,  
      sourceTypeId: lead.sourceTypeId,
      statusId: lead.statusId,
      gProductId: lead.gProductId,
      gSubProductId: lead.gSubProductId,
      remarks: lead.remarks,
      isActive: lead.isActive,
      createdAt: lead.createdAt,
      updatedAt: lead.updatedAt,
      sourceType,
      status,
      gProduct,
      gSubProduct,
      addresses,
      contacts,
    };
  } catch (error) {
    console.error('Get lead failed:', error);
    throw error;
  }
}






  async listLead(query: {
    page?: number;
    limit?: number;
    filters?: {
      statusId?: string;
      sourceTypeId?: string;
      dispositionId?: string;
      isActive?: boolean;
      createdBy?: string;
      updatedBy?: string;
      pospId?: string;
      gProductId?: string;
      gSubProductId?: string;
    };
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    dropdown?: boolean;
  },meta?:any) {
    try {
      const { where, orderBy, take, skip, dropdown } = buildQueryOptions({
        entityName: 'lead',
        filters: query.filters,
        searchTerm: query.searchTerm,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
        page: query.page,
        limit: query.limit,
        dropdown: query.dropdown,
        deletedField: 'isDeleted',
      });

      if (dropdown) {
        const select = Object.fromEntries(
          (DROPDOWN_FIELDS['lead'] || []).map(f => [f, true]),
        );

        const leads = await this.repo.findAll<any>('lead', {
          where,
          select,
          orderBy,
        });

        const total = leads.length;

        const kvIds = [
          ...leads.map(l => l.statusId),
          ...leads.map(l => l.sourceTypeId),
        ].filter(Boolean);

        const kvItems = kvIds.length
          ? await this.repo.findAll<any>('keyValueStore', {
            where: { id: { in: kvIds } },
          })
          : [];

        const kvMap = new Map(kvItems.map(k => [k.id, k]));

        return {
          items: leads.map(l => ({
            ...l,
            status: l.statusId ? kvMap.get(l.statusId) : null,
            sourceType: l.sourceTypeId ? kvMap.get(l.sourceTypeId) : null,
          })),
          total,
          page: 1,
          totalPages: 1,
          limit: total,
        };
      }

      const leads = await this.repo.findAll<any>('lead', {
        where,
        orderBy,
        skip,
        take,
      });

      if (!leads.length) {
        return {
          items: [],
          total: 0,
          page: query.page || 1,
          totalPages: 0,
          limit: query.limit || 0,
        };
      }

      const leadIds = leads.map(l => l.id);

      const entity = await this.repo.findFirst<any>('entityType', {
        name: 'Lead',
      });
      const entityTypeId = entity?.id;

      const addressMappings = entityTypeId
        ? await this.repo.findAll<any>('addressMapping', {
          where: { entityId: { in: leadIds }, entityTypeId },
          include: { address: true },
        })
        : [];

      const contacts = entityTypeId
        ? await this.repo.findAll<any>('contact', {
          where: {
            entityId: { in: leadIds },
            entityTypeId,
            isDeleted: false,
          },
        })
        : [];

      const kvIds = [
        ...leads.map(l => l.sourceTypeId),
        ...leads.map(l => l.statusId),
      ].filter(Boolean);

      const kvItems = kvIds.length
        ? await this.repo.findAll<any>('keyValueStore', {
          where: { id: { in: kvIds } },
        })
        : [];

      const kvMap = new Map(kvItems.map(k => [k.id, k]));


      const itemsWithNulls = await Promise.all(
        leads.map(async lead => {
          const leadAddressMappings = addressMappings.filter(
            m => m.entityId === lead.id && m.address,
          );

          const addresses = await Promise.all(
            leadAddressMappings.map(async m => {
              const addr = m.address;

              const [gCity, gPincode] = await Promise.all([
                addr.gCityId
                  ? safe(
                    this.grpcValidator.verify(
                      'masters',
                      'GetGeneralCity',
                      { id: addr.gCityId },
                      'city',
                      { returnData: true },
                    ),
                  )
                  : null,
                addr.gPincodeId
                  ? safe(
                    this.grpcValidator.verify(
                      'masters',
                      'GetGeneralPincode',
                      { id: addr.gPincodeId },
                      'pincode',
                      { returnData: true },
                    ),
                  )
                  : null,
              ]);

              if (!gCity || !gPincode) {
                return null;
              }

              return { ...addr, gCity, gPincode };
            }),
          );

          const validAddresses = addresses.filter(Boolean);
          if (!validAddresses.length) {
            return null;
          }

          const leadContacts = contacts.filter(c => c.entityId === lead.id);
          const gProduct = lead.gProductId
            ? await safe(
              this.grpcValidator.verify(
                'masters',
                'GetGeneralKeyValueStore',
                { id: lead.gProductId },
                'product',
                { returnData: true },
              ),
            )
            : null;

          const gSubProduct = lead.gSubProductId
            ? await safe(
              this.grpcValidator.verify(
                'masters',
                'GetGeneralKeyValueStore',
                { id: lead.gSubProductId },
                'product',
                { returnData: true },
              ),
            )
            : null;

          if (!gProduct || !gSubProduct) {
            return null;
          }
const posps = lead.pospId
      ? await this.getPospData(lead.pospId,meta?.authorization)
      : null;
        let posp= {id:posps.id,code: posps.code,
      name: [posps.first_name, posps.last_name].filter(Boolean).join(' '),
      email: posps.email,
      mobile: posps.mobile,}
          return {
            ...lead,
            sourceType: kvMap.get(lead.sourceTypeId) || null,
            status: kvMap.get(lead.statusId) || null,
            gProduct,
            gSubProduct,
            addresses: validAddresses,
            contacts: leadContacts,
            posp
          };
        }),
      );

      const items = itemsWithNulls.filter(Boolean);
      return {
        items,
        total: items.length,
        page: query.page || 1,
        totalPages: Math.ceil(items.length / (query.limit || 1)),
        limit: query.limit || 0,
      };
    } catch (error) {
      console.error('List lead failed:', error);
      return ResponseFactory.internalError('Failed to list leads');
    }
  }






  async deleteLead(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : typeof ids === 'string'
          ? ids.split(',').map(id => id.trim()).filter(Boolean)
          : [];

      const existingLeads = await this.repo.findAll<any>('lead', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      if (!existingLeads.length) {
        return ResponseFactory.notFound(
          `Leads with IDs ${idArray.join(', ')} not found or already deleted`,
        );
      }

      const foundIds = existingLeads.map(lead => lead.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        return ResponseFactory.notFound(
          `Leads with IDs ${notFoundIds.join(', ')} not found or already deleted`,
        );
      }

      await this.repo.updateMany(
        'lead',
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
          updatedAt: new Date(),
        },
      );

      return ResponseFactory.success(
        { deletedIds: foundIds },
        'Lead deleted successfully',
      );
    } catch (error) {
      throw error;
    }
  }












}
