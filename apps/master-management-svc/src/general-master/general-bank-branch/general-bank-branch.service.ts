import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable } from '@nestjs/common';
import { checkExistence } from '../../config/common/utils/prisma-utils';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateBranchWithAddressDto } from '../../motor-master/dtos/branch-address-map.dto';
import { handlePrismaError } from '@app/shared/helpers/prisma-error.helper';

@Injectable()
export class GeneralBankBranchService {
     private readonly repo: RepositoryService;
         
             constructor(private readonly prisma: PrismaService) {
                 this.repo = new RepositoryService(prisma);
             }
 async createBranchWithAddress(dto: CreateBranchWithAddressDto) {
  try {
    return await this.prisma.$transaction(async (tx) => {
      const ENTITY_TYPE_ID = '1';
      const CREATED_BY = 'user001';
      const bank = await checkExistence(tx.generalBank, dto.branch.bankId, 'Bank');

      await Promise.all([
        checkExistence(tx.generalPincode, dto.address.pinCodeId, 'PinCode'),
        checkExistence(tx.generalCity, dto.address.cityId, 'City'),
      
        checkExistence(tx.generalEntityType, ENTITY_TYPE_ID, 'EntityType'),
      ]);

      

      const branch = await tx.generalBankBranch.create({
        data: {
        
          bankId: dto.branch.bankId,
          name: dto.branch.name,
          code: dto.branch.code||'',
          isActive: dto.branch.isActive ?? true,
          createdBy: CREATED_BY,
        },
      });

      const address = await tx.generalAddress.create({
        data: {
          addressLine1: dto.address.addressLine1,
          addressLine2: dto.address.addressLine2 || null,
          landmark: dto.address.landmark || null,
          pincodeId: dto.address.pinCodeId,
          cityId: dto.address.cityId,
          latitude: dto.address.latitude || null,
          longitude: dto.address.longitude || null,
          createdBy: CREATED_BY,
        },
      });
      await tx.generalAddressMapping.create({
        data: {
          addressId: address.id,
          entityId: branch.id,
          entityTypeId: ENTITY_TYPE_ID,
          createdBy: CREATED_BY,
        },
      });

      console.log(`Branch created successfully: ${branch.id}`);
      return { branch, address };
    });
  } catch (error) {
    console.error('Branch creation failed:', error);
    throw handlePrismaError(error, 'Branch creation');
  }
}

//   async getBranchWithAddress(id: string) {
//     return this.prisma.$transaction(async (tx) => {
//       const branch = await tx.generalBankBranch.findUnique({
//         where: { id },
//         include: {
//           addresses: {
//             where: { entityId: '1' },
//             take: 1,
//           },
//         },
//       });

//       if (!branch) {
//         throw new RpcException({
//           code: 3,
//           message: `Branch with id ${id} not found`,
//         });
//       }

//       const findAdressByBranchId = await tx.generalAddressMapping.findFirst({
//         where: { entityId: branch.id, deleted: false }
//       });

//       const mapping = findAdressByBranchId?.addressId;
//       if (!mapping) {
//         throw new RpcException({
//           code: 3,
//           message: `Address mapping for branch id ${mapping} not found`,
//         });
//       }

//       const address = await tx.generalAddress.findUnique({
//         where: { id: mapping },
//       });

//       if (!address) {
//         throw new RpcException({
//           code: 3,
//           message: `Address with id ${mapping} not found`,
//         });
//       }
//       return {
//         branch: {
//           branch: {
//             id: branch.id,
//             iplBankBranchId: branch.iplBankBranchId,
//             iplBankId: branch.iplBankId,
//             bankId: branch.bankId,
//             name: branch.name,
//             code: branch.code,
//             active: branch.active,
//             deleted: branch.deleted,
//             createdBy: branch.createdBy,
//             updatedBy: branch.updatedBy,
//           },
//           address: {
//             addressLine1: address.addressLine1,
//             addressLine2: address.addressLine2,
//             landmark: address.landmark,
//             pinCodeId: address.pinCodeId,
//             cityId: address.cityId,
//             districtId: address.districtId,
//             stateId: address.stateId,
//             countryId: address.countryId,
//             latitude: address.latitude,
//             longitude: address.longitude,
//             createdBy: address.createdBy,
//             updatedBy: address.updatedBy,
//           },
//         },
//       };
//     });
//   }

//   async updateBranch(dto: any) {
//     try {
//       console.log('dto received', dto);

//       // Extract branch and address from branchWithAddress
//       const { branch, address } = dto.branchWithAddress;

//       if (!branch || !address) {
//         throw new RpcException('branch or address is missing');
//       }

//       const branchId = branch.id;

//       const existingBranch = await this.prisma.generalBankBranch.findFirst({
//         where: { id: branchId, deleted: false },
//       });

//       if (!existingBranch) {
//         throw new RpcException(`Branch with ID ${branchId} not found`);
//       }

//       const mapping = await this.prisma.generalAddressMapping.findFirst({
//         where: {
//           entityId: branchId,
//           entityTypeId: '1',
//           deleted: false,
//         },
//       });

//       if (!mapping) {
//         throw new RpcException(`No address mapping found for branch ID ${branchId}`);
//       }

//       await this.prisma.generalAddress.update({
//         where: { id: mapping.addressId },
//         data: {
//           ...address,
//         },
//       });

//       const updatedBranch = await this.prisma.generalBankBranch.update({
//         where: { id: branchId },
//         data: {
//           ...branch,
//           id: undefined, // prevent updating the PK
//         },
//         include: {
//           addresses: {
//             include: { address: true },
//           },
//         },
//       });

//       return updatedBranch;
//     } catch (error) {
//       handlePrismaError(error, 'Branch');
//     }
//   }

// async listBranch(filters: {
//   page: number;
//   limit: number;
//   searchTerm?: string;
//   sortBy?: string;
//   sortOrder?: 'asc' | 'desc';
//   active?: boolean;
//   deleted?: boolean;
//   bankId?: string;
//   entityTypeId?: string;
//   pinCodeId?: string;
//   cityId?: string;
//   districtId?: string;
//   stateId?: string;
//   countryId?: string;
//   dropdown?: boolean;
// }) {
//   const {
//     page,
//     limit,
//     searchTerm,
//     sortBy = 'createdAt',
//     sortOrder = 'desc',
//     active,
//     bankId,
//     entityTypeId,
//     pinCodeId,
//     cityId,
//     districtId,
//     stateId,
//     countryId,
//     dropdown = false,
//   } = filters;

//   const skip = (page - 1) * limit;

//   const allowedSortFields = ['name', 'createdAt', 'updatedAt'];
//   const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
//   const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc';

//   // Validate filter IDs existence
//   if (!dropdown && (pinCodeId || cityId || districtId || stateId || countryId || entityTypeId)) {
//     const validationPromises: Promise<any>[] = [];

//     if (pinCodeId) {
//       validationPromises.push(
//         checkExistence(this.prisma.generalPinCode, pinCodeId, 'PinCode')
//       );
//     }
//     if (cityId) {
//       validationPromises.push(
//         checkExistence(this.prisma.generalCity, cityId, 'City')
//       );
//     }
//     if (districtId) {
//       validationPromises.push(
//         checkExistence(this.prisma.generalDistrict, districtId, 'District')
//       );
//     }
//     if (stateId) {
//       validationPromises.push(
//         checkExistence(this.prisma.generalState, stateId, 'State')
//       );
//     }
//     if (countryId) {
//       validationPromises.push(
//         checkExistence(this.prisma.generalCountry, countryId, 'Country')
//       );
//     }
//     if (entityTypeId) {
//       validationPromises.push(
//         checkExistence(this.prisma.generalEntityType, entityTypeId, 'EntityType')
//       );
//     }

//     await Promise.all(validationPromises);
//   }

//   const branchWhere: any = { deleted: false };
//   if (active !== undefined) branchWhere.active = active;
//   if (searchTerm) branchWhere.name = { contains: searchTerm, mode: 'insensitive' };
//   if (bankId) branchWhere.bankId = bankId;

//   if (!dropdown && (entityTypeId || pinCodeId || cityId || districtId || stateId || countryId)) {
//     const addressMappingSomeWhere: any = { deleted: false, active: true };
    
//     if (entityTypeId) {
//       addressMappingSomeWhere.entityTypeId = entityTypeId;
//     }
    
//     const addressSomeWhere: any = { deleted: false, active: true };
//     let hasAddressFilters = false;
    
//     if (pinCodeId) {
//       addressSomeWhere.pinCodeId = pinCodeId;
//       hasAddressFilters = true;
//     }
//     if (cityId) {
//       addressSomeWhere.cityId = cityId;
//       hasAddressFilters = true;
//     }
//     if (districtId) {
//       addressSomeWhere.districtId = districtId;
//       hasAddressFilters = true;
//     }
//     if (stateId) {
//       addressSomeWhere.stateId = stateId;
//       hasAddressFilters = true;
//     }
//     if (countryId) {
//       addressSomeWhere.countryId = countryId;
//       hasAddressFilters = true;
//     }

//     if (hasAddressFilters) {
//       addressMappingSomeWhere.address = addressSomeWhere;
//     }

//     branchWhere.addresses = {
//       some: addressMappingSomeWhere,
//     };
//   }

//   // Build nested address mapping filters (only if not dropdown)
//   const addressMappingWhere: any = { deleted: false };
  
//   if (!dropdown) {
//     if (entityTypeId) {
//       addressMappingWhere.entityTypeId = entityTypeId;
//     }

//     // Build filters for GeneralAddress table through the address relationship
//     const addressFilters: any = { deleted: false };
//     if (pinCodeId) addressFilters.pinCodeId = pinCodeId;
//     if (cityId) addressFilters.cityId = cityId;
//     if (districtId) addressFilters.districtId = districtId;
//     if (stateId) addressFilters.stateId = stateId;
//     if (countryId) addressFilters.countryId = countryId;

//     // Only add address filter if there are any filters to apply
//     if (Object.keys(addressFilters).length > 1) { 
//       addressMappingWhere.address = addressFilters;
//     }
//   }

//   const queryInclude = dropdown
//     ? { bank: true }
//     : {
//         bank: true,
//         addresses: {
//           where: addressMappingWhere,
//           include: {
//             entityType: true,
//             address: {
//               include: {
//                 city: true,
//                 district: true,
//                 state: true,
//                 country: true,
//               },
//             },
//           },
//         },
//       };

//   const branches = await this.prisma.generalBankBranch.findMany({
//     where: branchWhere,
//     skip,
//     take: limit,
//     orderBy: { [orderField]: orderDirection },
//     include: queryInclude,
//   });

//   const totalItems = await this.prisma.generalBankBranch.count({ where: branchWhere });

//   const items = branches.map(branch => {
//     if (dropdown) {
//       return {
//         id: branch.id,
//         name: branch.name,
//         code: branch.code,
//       };
//     }

//     return {
//       branch: {
//         id: branch.id,
//         iplBankBranchId: branch.iplBankBranchId,
//         iplBankId: branch.iplBankId,
//         bankId: branch.bankId,
//         name: branch.name,
//         code: branch.code,
//         active: branch.active,
//         deleted: branch.deleted,
//         createdBy: branch.createdBy || '',
//         updatedBy: branch.updatedBy || '',
//         bank: branch.bank ? { id: branch.bank.id, name: branch.bank.name } : null,
//       },
//       address: (branch as any).addresses?.[0]?.address
//         ? {
//             addressLine1: (branch as any).addresses[0].address.addressLine1,
//             addressLine2: (branch as any).addresses[0].address.addressLine2 || '',
//             landmark: (branch as any).addresses[0].address.landmark || '',
//             pinCodeId: (branch as any).addresses[0].address.pinCodeId,
//             cityId: (branch as any).addresses[0].address.cityId,
//             districtId: (branch as any).addresses[0].address.districtId,
//             stateId: (branch as any).addresses[0].address.stateId,
//             countryId: (branch as any).addresses[0].address.countryId,
//             latitude: (branch as any).addresses[0].address.latitude || 0,
//             longitude: (branch as any).addresses[0].address.longitude || 0,
//             createdBy: (branch as any).addresses[0].address.createdBy || '',
//             updatedBy: (branch as any).addresses[0].address.updatedBy || '',
//             entityType: (branch as any).addresses[0].entityType
//               ? { id: (branch as any).addresses[0].entityType.id, name: (branch as any).addresses[0].entityType.name }
//               : null,
//           }
//         : null,
//     };
//   });

//   return {
//     items,
//     totalItems,
//     currentPage: page,
//     totalPages: Math.ceil(totalItems / limit),
//   };
// }

//   async deleteBranch(id: string) {
//     // 1️⃣ Check if the branch exists
//     const existingBranch = await this.prisma.generalBankBranch.findUnique({
//       where: { id },
//     });
//     if (!existingBranch) {
//       throw new RpcException(`Branch with ID ${id} not found`);
//     }
//     if (existingBranch.deleted) {
//       throw new RpcException(`Branch with ID ${id} is already deleted`);
//     }

//     // 2️⃣ Find the mapped address and include the actual address
//     const mapping = await this.prisma.generalAddressMapping.findFirst({
//       where: { entityId: id, deleted: false },
//       include: { address: true },
//     });

//     // 3️⃣ Build transaction array
//     const tx: any[] = [
//       this.prisma.generalBankBranch.update({
//         where: { id },
//         data: { deleted: true },
//       }),
//     ];

//     if (mapping) {
//       tx.push(
//         this.prisma.generalAddressMapping.update({
//           where: { id: mapping.id },
//           data: { deleted: true },
//         })
//       );

//       if (mapping.address) {
//         tx.push(
//           this.prisma.generalAddress.update({
//             where: { id: mapping.address.id },
//             data: { deleted: true },
//           })
//         );
//       }
//     }

//     // 4️⃣ Run transaction
//     await this.prisma.$transaction(tx);

//     return { message: `Branch, its mapping, and the address have been deleted.` };
//   }
}
