import { Injectable } from '@nestjs/common';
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

@Injectable()
export class PincodeService {
  private readonly repo: RepositoryService;
     
         constructor(private readonly prisma: PrismaService) {
             this.repo = new RepositoryService(prisma);
         }
async createGeneralPincode(dto: CreateGeneralPincodeDto) {
  const city = await this.repo.findFirst<GeneralCity>('generalCity', {
    id: dto.cityId,
    isDeleted: false,
  });

  if (!city) {
    return ResponseFactory.notFound(
ResponseMessages.GENERAL_CITY.NOT_FOUND    );
  }

  const existingPincode = await this.repo.findFirst<GeneralPincode>('generalPincode', {
    cityId: dto.cityId,
    pincode: dto.pincode,
    isDeleted: false,
  });

  if (existingPincode) {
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
return newPincode
}



 async getPincode(id: string) {
  const pincode = await this.repo.findFirst<GeneralPincode>('generalPincode', {
    id,
    isDeleted: false,
  });

  if (!pincode) {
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

  return {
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




 async updatePincode(id: string, dto: UpdateGeneralPincodeDto) {
  const existing = await this.repo.findFirst<GeneralPincode>('generalPincode', {
    id,
    isDeleted: false,
  });

  if (!existing) {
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
      return ResponseFactory.conflict(ResponseMessages.GENERAL_PINCODE.ALREADY_EXISTS);
    }
  }
  const city = await this.repo.findFirst<GeneralCity>('generalCity', {
    id: finalCityId,
    isDeleted: false,
  });

  if (!city) {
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

  return updated;
}


 async deletePincode(ids: string[] | string) {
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