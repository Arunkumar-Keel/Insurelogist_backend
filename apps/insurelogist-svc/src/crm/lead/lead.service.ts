import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma-service/prisma.service';
import { ResponseFactory } from '@app/shared';
import { KeyValueStore } from '../key-value-store/interface/key-value-store.interface';
import { DynamicGrpcValidationService } from '@app/shared/grpc/dynamic-grpc-validation.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class LeadService {
  private readonly repo: RepositoryService;

  constructor(private readonly prisma: PrismaService, private readonly grpcValidator: DynamicGrpcValidationService,
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createLead(dto: any) {
    try {

      const disposition = await this.repo.findFirst<KeyValueStore>('keyValueStore', {
        id: dto.dispositionId,
        isDeleted: false,
      });

      if (!disposition) {
        return ResponseFactory.notFound(
          "disposition not found"
        );
      }

      const status = await this.repo.findFirst<KeyValueStore>('keyValueStore', {
        id: dto.statusId,
        isDeleted: false,
      });

      if (!status) {
        return ResponseFactory.notFound(
          "status not found"
        );
      }
      const sourceType = await this.repo.findFirst<KeyValueStore>('keyValueStore', {
        id: dto.sourceTypeId,
        isDeleted: false,
      });

      if (!sourceType) {
        return ResponseFactory.notFound(
          "sourceType not found"
        );
      }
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
      const lead = await this.repo.create<any, any>('lead', {
        firstName: dto.firstName,
        lastName: dto.lastName,
        dateOfBirth: dto.dateOfBirth ?? null,
        sourceTypeId: dto.sourceTypeId,
        pospId: dto.pospId,
        statusId: dto.statusId,
        gProductId: dto.gProductId,
        gSubProductId: dto.gSubProductId,
        dispositionId: dto.dispositionId ?? null,
        remarks: dto.remarks ?? null,
        isActive: dto.isActive ?? true,
      });


      let entity = await this.repo.findFirst<any>('entityType', {
        name: 'Lead',
      });

      entity ??= await this.repo.create<any, any>('entityType', {
        id: lead.id,
        name: 'Lead',
        code: 'Lead',
        description: 'Lead entity',
        isActive: true,
      });

      let address = null;
      if (dto.address) {

        if (dto.address.gCityId) {
          await this.grpcValidator.verify(
            "masters",
            "GetGeneralCity",
            { id: dto.address.gCityId },
            "general city",
            { returnData: false }
          );
        }
        if (dto.address.gPincodeId) {
          await this.grpcValidator.verify(
            "masters",
            "GetGeneralPincode",
            { id: dto.address.gPincodeId },
            "general pincode",
            { returnData: false }
          );
        }


        const address = await this.repo.create<any, any>('address', {
          addressLine1: dto.address.addressLine1,
          addressLine2: dto.address.addressLine2 ?? null,
          landmark: dto.address.landmark ?? null,
          gPincodeId: dto.address.gPincodeId,
          gCityId: dto.address.gCityId,
          latitude: parseFloat(dto.address.latitude ?? 0),
          longitude: parseFloat(dto.address.longitude ?? 0),
        });

        await this.repo.create('addressMapping', {
          addressId: address.id,
          entityId: lead.id,
          entityTypeId: entity.id,
        });
      }

      let contacts: any[] = [];
      if (dto.contacts && dto.contacts.length > 0) {
        contacts = dto.contacts.map((c) => ({
          entityTypeId: entity.id,
          entityId: lead.id,
          value: c.value,
          contactType: c.contactType,
          primary: c.primary ?? false,
          isActive: c.isActive ?? true,
        }));

        await this.repo.createMany('contact', contacts);
      }

      return {
        lead,
        address,
        contacts,
      };
    } catch (error) {
      console.error('Lead creation failed:', error);
      throw error;
    }
  }

  async updateLead(id: string, dto: any) {
    try {
      const existingLead = await this.repo.findFirst<any>('lead', {
        id,
        isDeleted: false,
      });

      if (!existingLead) {
        return ResponseFactory.notFound('Lead not found');
      }

      if (dto.dispositionId) {
        const disposition = await this.repo.findFirst<KeyValueStore>('keyValueStore', {
          id: dto.dispositionId,
          isDeleted: false,
        });
        if (!disposition) return ResponseFactory.notFound('Disposition not found');
      }

      if (dto.statusId) {
        const status = await this.repo.findFirst<KeyValueStore>('keyValueStore', {
          id: dto.statusId,
          isDeleted: false,
        });
        if (!status) return ResponseFactory.notFound('Status not found');
      }

      if (dto.sourceTypeId) {
        const sourceType = await this.repo.findFirst<KeyValueStore>('keyValueStore', {
          id: dto.sourceTypeId,
          isDeleted: false,
        });
        if (!sourceType) return ResponseFactory.notFound('Source Type not found');
      }
      if (dto.gProductId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gProductId },
          "general product",
          { returnData: false }
        );
      }

      if (dto.gSubProductId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gSubProductId },
          "general sub-product",
          { returnData: false }
        );
      }

      if (dto.address?.gCityId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralCity",
          { id: dto.address.gCityId },
          "general city",
          { returnData: false }
        );
      }

      if (dto.address?.gPincodeId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralPincode",
          { id: dto.address.gPincodeId },
          "general pincode",
          { returnData: false }
        );
      }

      const updatedLead = await this.repo.update<any, any>(
        'lead',
        { id },
        {
          firstName: dto.firstName ?? existingLead.firstName,
          lastName: dto.lastName ?? existingLead.lastName,
          dateOfBirth: dto.dateOfBirth ?? existingLead.dateOfBirth,
          sourceTypeId: dto.sourceTypeId ?? existingLead.sourceTypeId,
          pospId: dto.pospId ?? existingLead.pospId,
          statusId: dto.statusId ?? existingLead.statusId,
          gProductId: dto.gProductId ?? existingLead.gProductId,
          gSubProductId: dto.gSubProductId ?? existingLead.gSubProductId,
          dispositionId: dto.dispositionId ?? existingLead.dispositionId,
          remarks: dto.remarks ?? existingLead.remarks,
          isActive: dto.isActive ?? existingLead.isActive,
          updatedAt: new Date(),
        },
      );


      let entity = await this.repo.findFirst<any>('entityType', { name: 'Lead' });

      entity ??= await this.repo.create<any, any>('entityType', {
        id: updatedLead.id,
        name: 'Lead',
        code: 'Lead',
        description: 'Lead entity',
        isActive: true,
      });


      let updatedAddress: any = null;

      if (dto.address) {
        const addressMapping = await this.repo.findFirst<any>('addressMapping', {
          entityId: id,
          entityTypeId: entity.id,
        });

        if (addressMapping) {
          updatedAddress = await this.repo.update<any, any>(
            'address',
            { id: addressMapping.addressId },
            {
              addressLine1: dto.address.addressLine1,
              addressLine2: dto.address.addressLine2 ?? null,
              landmark: dto.address.landmark ?? null,
              gPincodeId: dto.address.gPincodeId,
              gCityId: dto.address.gCityId,
              latitude: parseFloat(dto.address.latitude ?? 0),
              longitude: parseFloat(dto.address.longitude ?? 0),
            }
          );
        } else {
          updatedAddress = await this.repo.create<any, any>('address', {
            addressLine1: dto.address.addressLine1,
            addressLine2: dto.address.addressLine2 ?? null,
            landmark: dto.address.landmark ?? null,
            gPincodeId: dto.address.gPincodeId,
            gCityId: dto.address.gCityId,
            latitude: parseFloat(dto.address.latitude ?? 0),
            longitude: parseFloat(dto.address.longitude ?? 0),
          });

          await this.repo.create('addressMapping', {
            addressId: updatedAddress.id,
            entityId: updatedLead.id,
            entityTypeId: entity.id,
          });
        }
      }


      let updatedContacts: any[] = [];

      if (dto.contacts) {
        await this.repo.deleteMany('contact', {
          entityId: id,
          entityTypeId: entity.id,
        });

        updatedContacts = dto.contacts.map((c) => ({
          entityTypeId: entity.id,
          entityId: updatedLead.id,
          value: c.value,
          contactType: c.contactType,
          primary: c.primary ?? false,
          isActive: c.isActive ?? true,
        }));

        await this.repo.createMany('contact', updatedContacts);
      }

      return {
        lead: updatedLead,
        address: updatedAddress,
        contacts: updatedContacts,
      };
    } catch (error) {
      console.error('Lead update failed:', error);
      throw error;
    }
  }
  async getLead(id: string) {
    try {
      const lead = await this.repo.findFirst<any>('lead', {
        id,
        isDeleted: false,
      });

      if (!lead) {
        return ResponseFactory.notFound('Lead not found');
      }
      const sourceType = lead.sourceTypeId
        ? await this.repo.findFirst<any>('keyValueStore', {
          id: lead.sourceTypeId,
          isDeleted: false,
        })
        : null;

      const status = lead.statusId
        ? await this.repo.findFirst<any>('keyValueStore', {
          id: lead.statusId,
          isDeleted: false,
        })
        : null;

      const gProduct = (await this.grpcValidator.verify(
        'masters',
        'GetGeneralKeyValueStore',
        { id: lead.gProductId },
        'product',
        { returnData: true },
      )) || null;

      const gSubProduct = (await this.grpcValidator.verify(
        'masters',
        'GetGeneralKeyValueStore',
        { id: lead.gSubProductId },
        'product',
        { returnData: true },
      )) || null;



      const entity = await this.repo.findFirst<any>('entityType', {
        name: 'Lead',
      });


      let address: any = null;

      if (entity) {
        const addressMapping = await this.repo.findFirst<any>('addressMapping', {
          entityId: id,
          entityTypeId: entity.id,
        });

        if (addressMapping) {
          const addr = await this.repo.findFirst<any>('address', {
            id: addressMapping.addressId,
          });

          if (addr) {
            address = {
              addressLine1: addr.addressLine1,
              addressLine2: addr.addressLine2,
              landmark: addr.landmark,
              latitude: addr.latitude,
              longitude: addr.longitude,
              cityId: addr.gCityId,
              pinCodeId: addr.gPincodeId,
            };
          }
        }
      }


      const contacts =
        entity &&
        (await this.repo.findAll<any>('contact', {
          where: {
            entityId: id,
            entityTypeId: entity.id,
            isDeleted: false,
          },
        }));

      const responseData = {
        lead: {
          ...lead,
          sourceType,
          status,
          gProduct,
          gSubProduct,
        },
        address,
        contacts: contacts || [],
      };



      return responseData;
    } catch (error) {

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
  }) {
    console.log(query, "queryyyyyy")
    try {
      // Build query options using utility
      const { where, orderBy, take, skip, select, dropdown } = buildQueryOptions({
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

      // -------------------
      // Dropdown minimal data
      // -------------------
   if (dropdown) {
  //  DO NOT use skip & take
  const leads = await this.repo.findAll<any>('lead', {
    where,
    select,
    orderBy, // sorting is fine
  });

  const total = leads.length;

  const kvIds = [...new Set([
    ...leads.map(x => x.statusId),
    ...leads.map(x => x.sourceTypeId),
  ].filter(Boolean))];

  const kvItems = kvIds.length
    ? await this.repo.findAll<any>('keyValueStore', {
        where: { id: { in: kvIds } },
      })
    : [];

  const kvMap = new Map(kvItems.map(k => [k.id, k]));

  return {
    items: leads.map(lead => ({
      id: lead.id,
      firstName: lead.firstName,
      lastName: lead.lastName,
      pospId: lead.pospId,
      status: lead.statusId ? kvMap.get(lead.statusId) : null,
      sourceType: lead.sourceTypeId ? kvMap.get(lead.sourceTypeId) : null,
    })),
    total,
    page: 1,
    totalPages: 1,
    limit: total,
  };
}



      // -------------------
      // Fetch leads with pagination
      // -------------------
      const leads = await this.repo.findAll<any>('lead', { where, orderBy, skip, take });
      const totalItems = await this.repo.count('lead', where);

      if (!leads.length) {
        return { items: [], total: 0, page: query.page || 1, totalPages: 0, limit: query.limit ||0 };
      }

      const leadIds = leads.map((l) => l.id);
      const entity = await this.repo.findFirst<any>('entityType', { name: 'Lead' });
      const entityTypeId = entity?.id;

      // -------------------
      // Bulk addresses
      // -------------------
      const addressMappings = entityTypeId
        ? await this.repo.findAll<any>('addressMapping', {
          where: { entityId: { in: leadIds }, entityTypeId },
          include: { address: true },
        })
        : [];

      // -------------------
      // Bulk contacts
      // -------------------
      const contacts = entityTypeId
        ? await this.repo.findAll<any>('contact', {
          where: { entityId: { in: leadIds }, entityTypeId, isDeleted: false },
        })
        : [];

      // -------------------
      // Bulk KeyValueStore mapping
      // -------------------
      const kvIds = [
        ...leads.map((x) => x.sourceTypeId).filter(Boolean),
        ...leads.map((x) => x.statusId).filter(Boolean),
        ...leads.map((x) => x.gProductId).filter(Boolean),
        ...leads.map((x) => x.gSubProductId).filter(Boolean),
      ];

      const kvItems = kvIds.length
        ? await this.repo.findAll<any>('keyValueStore', { where: { id: { in: kvIds } } })
        : [];

      const kvMap = new Map(kvItems.map((k) => [k.id, k]));


      const items = await Promise.all(
        leads.map(async (lead) => {
          const mapping = addressMappings.find((m) => m.entityId === lead.id);
          const address = mapping?.address
            ? {
              addressLine1: mapping.address.addressLine1,
              addressLine2: mapping.address.addressLine2,
              landmark: mapping.address.landmark,
              latitude: mapping.address.latitude,
              longitude: mapping.address.longitude,
              cityId: mapping.address.gCityId,
              pinCodeId: mapping.address.gPincodeId,
            }
            : null;

          const leadContacts = contacts.filter((c) => c.entityId === lead.id);

          // 🔥 Fetch from masters via gRPC
          const gProduct =
            (await this.grpcValidator.verify(
              'masters',
              'GetGeneralKeyValueStore',
              { id: lead.gProductId },
              'product',
              { returnData: true }
            )) || null;

          const gSubProduct =
            (await this.grpcValidator.verify(
              'masters',
              'GetGeneralKeyValueStore',
              { id: lead.gSubProductId },
              'product',
              { returnData: true }
            )) || null;

          return {
            lead: {
              ...lead,
              sourceType: kvMap.get(lead.sourceTypeId) || null,
              status: kvMap.get(lead.statusId) || null,
              gProduct,
              gSubProduct,
            },
            address,
            contacts: leadContacts,
          };
        })
      );

console.log(items,"bhhbbhbhhbbh")
      return {
        items,
        total: totalItems,
        page: query.page || 1,
        totalPages: Math.ceil(totalItems / (query.limit || 1)),
        limit: query.limit || 0,
      };
    } catch (error) {
      console.error('List lead failed:', error);
      throw error;
    }

    
  }

 async deleteLead(id:  string[] | string) {
  try {
    const existing = await this.repo.findFirst<any>("lead", {
      id,
      isDeleted: false,
    });

    if (!existing) {
      return ResponseFactory.notFound("Lead not found");
    }

   await this.repo.update<any, any>(
  "lead",
  { id },
  {
    isDeleted: true,
    deletedAt: new Date(),
    updatedAt: new Date(),
  },
);


   
    return {
      message: "Lead deleted successfully",
      id,
    };
  } catch (error) {
    console.error("DELETE_LEAD_ERROR", error);


    throw error;
  }
}











}
