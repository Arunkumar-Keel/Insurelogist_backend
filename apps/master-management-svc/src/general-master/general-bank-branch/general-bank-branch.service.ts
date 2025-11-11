import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ContactType, CreateBranchWithAddressDto } from '../../motor-master/dtos/branch-address-map.dto';
import { ResponseFactory } from '@app/shared';
import { Branch, Entity ,Address, Contact, AddressMapping} from './interface/general-bank-branch.interface';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class GeneralBankBranchService {
     private readonly repo: RepositoryService;
         
             constructor(private readonly prisma: PrismaService) {
                 this.repo = new RepositoryService(prisma);
             }
 async createBranchWithAddress(dto: CreateBranchWithAddressDto) {
  try {
const existingBranch = await this.repo.findFirst<Branch>(
  'generalBankBranch',
  {
    bankId: dto.branch.bankId,
    name: dto.branch.name,
    code: dto.branch.code ?? '',
  }
);

if (existingBranch) {
  return ResponseFactory.conflict(
    `Branch with name "${dto.branch.name}" and code "${dto.branch.code}" already exists for this bank.`
  );
}
    const branch = await this.repo.create<Branch, Partial<Branch>>(
      'generalBankBranch',
      {
        bankId: dto.branch.bankId,
        name: dto.branch.name,
        code: dto.branch.code || '',
        isActive: dto.branch.isActive ?? true,
      }
    );

 const address = await this.repo.create<Address, Partial<Address>>(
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


    await this.repo.create('generalAddressMapping', {
      addressId: address.id,
      entityId: branch.id,
      entityTypeId: entity.id,
    });

     let contacts: Contact[] = [];
    if (dto.contacts && dto.contacts.length > 0) {
      contacts = dto.contacts.map((c) => ({
        entityTypeId: entity.id,
        entityId: branch.id,
        value: c.value,
        contactType: c.contactType ?? ContactType.OTHER,
        primary: c.primary ?? false,
        isActive: c.isActive ?? true,
      }));

      await this.repo.createMany<Contact>('generalContact', contacts);
    }

     

    return { branch, address, contacts };
  } catch (error) {
    console.error('Branch creation failed:', error);
    throw error; 
  }
}




async getBranchWithAddress(id: string) {
  return this.prisma.$transaction(async (tx) => {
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
                city: true,
                pinCode: true,
              },
            },
          },
        },
      },
    });

    if (!branch) {
      throw ResponseFactory.conflict("Branch not found");
    }

    const addressMapping = branch.addresses?.[0];
    if (!addressMapping?.address) {
      throw ResponseFactory.conflict("Address not found for branch");
    }
    const address = addressMapping.address;

    const entityType = addressMapping.entityType; 
    const contacts = await tx.generalContact.findMany({
      where: {
        entityId: id,
        entityTypeId: entityType?.id,
        isDeleted: false,
      },
    });

    return {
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
      address: {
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
          ? { id: address.city.id, name: address.city.name }
          : null,
        pinCode: address.pinCode
          ? { id: address.pinCode.id, code: address.pinCode.pincode }
          : null,
        
      },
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
  });
}






 async updateBranch(dto: any) {
  try {
    const { branch, address, contacts: contactDtos } = dto.branchWithAddress;

    if (!branch || !address) {
      return ResponseFactory.validationError([
        { code: 'INVALID_ARGUMENT', message: 'Branch or address data is missing' },
      ]);
    }

    const branchId = branch.id;

    const existingBranch = await this.repo.findFirst<Branch>('generalBankBranch', {
      id: branchId,
      isDeleted: false,
    });

    if (!existingBranch) {
      return ResponseFactory.notFound(`Branch with ID ${branchId} not found`);
    }

    const updatedBranch = await this.repo.update<Branch, Partial<Branch>>(
      'generalBankBranch',
      { id: branchId },
      {
        name: branch.name,
        code: branch.code ?? '',
        isActive: branch.isActive ?? true,
        updatedAt: new Date(),
      }
    );

    let mapping = await this.repo.findFirst<AddressMapping>('generalAddressMapping', {
      entityId: branchId,
      isDeleted: false,
    });

    if (!mapping) {
      return ResponseFactory.notFound(`Address mapping for branch ID ${branchId} not found`);
    }

    let entity = await this.repo.findFirst<Entity>('generalEntityType', { name: 'Branch' });
    if (!entity) {
      entity = await this.repo.create<Entity, Partial<Entity>>('generalEntityType', {
        name: 'Branch',
        description: 'Branch entity',
        isActive: true,
      });
    }

    const updatedAddress = await this.repo.update<Address, Partial<Address>>(
      'generalAddress',
      { id: mapping.addressId },
      {
        addressLine1: address.addressLine1,
        addressLine2: address.addressLine2 ?? undefined,
        landmark: address.landmark ?? undefined,
        pincodeId: address.pinCodeId,
        cityId: address.cityId,
        latitude: address.latitude ?? undefined,
        longitude: address.longitude ?? undefined,
        updatedAt: new Date(),
      }
    );

    await this.repo.update<AddressMapping, Partial<AddressMapping>>(
      'generalAddressMapping',
      { id: mapping.id },
      { entityTypeId: entity.id, updatedAt: new Date() }
    );

    let updatedContacts: Contact[] = [];
    if (contactDtos && contactDtos.length > 0) {
      for (const contact of contactDtos) {
        const existingContact = await this.repo.findFirst<Contact>('generalContact', {
          entityId: branchId,
          entityTypeId: entity.id,
          contactType: contact.contactType ?? ContactType.OTHER,
          isDeleted: false,
        });

        if (existingContact) {
          const updated = await this.repo.update<Contact, Partial<Contact>>(
            'generalContact',
            { id: existingContact.id },
            {
              value: contact.value,
              primary: contact.primary ?? false,
              isActive: contact.isActive ?? true,
              updatedAt: new Date(),
            }
          );
          updatedContacts.push(updated);
        } else {
          const created = await this.repo.create<Contact, Partial<Contact>>('generalContact', {
            entityTypeId: entity.id,
            entityId: branchId,
            value: contact.value,
            contactType: contact.contactType ?? ContactType.OTHER,
            primary: contact.primary ?? false,
            isActive: contact.isActive ?? true,
          });
          updatedContacts.push(created);
        }
      }
    }

    return { branch: updatedBranch, address: updatedAddress, contacts: updatedContacts };
  } catch (error) {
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
  const {
    page ,
    limit ,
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

  const { where, orderBy, take, skip, select } = buildQueryOptions({
    entityName: "generalbankbranch", 
    filters: {
      ...(bankId ? { bankId } : {}),
      ...(isActive !== undefined ? { isActive: isActive } : {}),
    },
    searchTerm,
    sortBy,
    sortOrder,
    page,
    limit,
    dropdown,
  });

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
            name: true
          }
        }
      },
    });

    const totalItems = await this.prisma.generalBankBranch.count({ where });

    const items = branches.map((branch) => ({
      branch: {
        id: branch.id,
        name: branch.name,
        code: branch.code,
        isActive: branch.isActive,
        bank: branch.bank
      }
    }));

    return {
      data: {
        items,
        totalItems,
        currentPage: page,
        totalPages: Math.ceil(totalItems / limit),
      },
    };
  }

  const addressFilters: any = { isDeleted: false };

  if (entityTypeId) addressFilters.entityTypeId = entityTypeId;
  if (pincodeId || cityId) {
    addressFilters.address = {};
    if (pincodeId) addressFilters.address.pincodeId = pincodeId;
    if (cityId) addressFilters.address.cityId = cityId;
  }

  if (Object.keys(addressFilters).length > 1) {
    where.addresses = { some: addressFilters };
  }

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
              city: true,
              pinCode: true,
            },
          },
        },
      },
    },
  });

  const totalItems = await this.prisma.generalBankBranch.count({ where });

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

    contactsByBranch = contacts.reduce((acc, contact) => {
      if (!acc[contact.entityId]) acc[contact.entityId] = [];
      acc[contact.entityId].push(contact);
      return acc;
    }, {} as Record<string, any[]>);
  }

  const items = branches.map((branch) => {
    const addressData = branch.addresses?.[0]?.address;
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
        bank: branch.bank ? { id: branch.bank.id, name: branch.bank.name } : null,
      },
      address: addressData
        ? {
            addressLine1: addressData.addressLine1,
            addressLine2: addressData.addressLine2 || '',
            landmark: addressData.landmark || '',
            pinCodeId: addressData.pincodeId,
            cityId: addressData.cityId,
            latitude: addressData.latitude || 0,
            longitude: addressData.longitude || 0,
             city: addressData.city
            ? {
                id: addressData.city.id,
                name: addressData.city.name,
              }
            : null,
          pinCode: addressData.pinCode
            ? {
                id: addressData.pinCode.id,
                code: addressData.pinCode.pincode,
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
}




 async deleteBranch(ids: string[] | string) {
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

  return { message: `Branches, their mappings, and addresses have been deleted.` };
}


}
