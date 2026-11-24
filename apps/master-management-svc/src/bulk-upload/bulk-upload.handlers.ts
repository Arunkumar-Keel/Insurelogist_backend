import { PrismaService } from "../prisma/prisma.service";
import { ResponseFactory } from "@app/shared";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { NotFound } from "@aws-sdk/client-s3/dist-types";

export async function createBodyStyle(prisma: PrismaService, row: any) {

  if (!row.motorBodyTypeId) {
     return ResponseFactory.notFound("motorBodyTypeId is required for body style");
  }

  // Validate body type exists
  const bodyType = await prisma.motorBodyType.findFirst({
    where: { id: row.motorBodyTypeId, isDeleted: false },
  });

  if (!bodyType) {
    return ResponseFactory.notFound(`Motor body type not found for id=${row.motorBodyTypeId}`);
  }

  // Check for existing style under the same body type
  const existing = await prisma.motorBodyStyle.findFirst({
    where: {
      name: row.name,
      motorBodyTypeId: row.motorBodyTypeId,
      isDeleted: false,
    },
  });

  if (existing) {
    return ResponseFactory.notFound(`Body style already exists with name: ${row.name} for body type ${row.motorBodyTypeId}`);
  }

  return prisma.motorBodyStyle.create({
    data: {
      name: row.name,
      motorBodyTypeId: row.motorBodyTypeId,
      isActive: row.isActive ?? true

    },
  });
}

export async function createBodyType(prisma: PrismaService, row: any) {
  const existing = await prisma.motorBodyType.findFirst({
    where: { name: row.name, isDeleted: false },
  });

  if (existing) {
   return ResponseFactory.notFound(`Body type already exists with name: ${row.name}`);
  }
  return prisma.motorBodyType.create({
    data: {
      name: row.name,
      isActive: row.isActive ?? true

    },
  });
}

/**
 *  Motor Key Value Store
 */
export async function createMotorKeyValue(prisma: PrismaService, row: any) {
  const category = await prisma.motorKeyValueCategory.findUnique({
    where: { id: row.categoryId },
  });

  if (!category) {
    return ResponseFactory.notFound(`MotorKeyValueCategory not found for categoryId=${row.categoryId}`);
  }

  let parentKeyId: string | null = null;
  if (row.parentKeyId) {
    const parent = await prisma.motorKeyValueStore.findUnique({
      where: { id: row.parentKeyId },
      select: { id: true },
    });

    if (!parent) {
      return ResponseFactory.notFound(`Parent MotorKeyValueStore not found for parentKeyId=${row.parentKeyId}`);
    }
    parentKeyId = parent.id;
  }



  return prisma.motorKeyValueStore.create({
    data: {
      keyName: row.keyName,
      categoryId: row.categoryId,
      parentKeyId,
      sortOrder: row.sortOrder ?? 0,
      isActive: row.isActive ?? true,
      isDeleted: row.isDeleted ?? false,
    },
  });
}

/**
 *  Country
 */

export async function createGeneralCountry(prisma: PrismaService, row: any) {
  const rawId = row.id ?? row.ID ?? row.Id;
  const id = typeof rawId === 'string' ? rawId.trim() : rawId;
  const hasId = Boolean(id);

  const existing = await prisma.generalCountry.findFirst({
    where: {
      OR: [
        ...(hasId ? [{ id }] : []),
        {
          name: row.name,
          code: row.code,
          isDeleted: false,
        },
      ],
    },
  });

  if (existing) {
    return ResponseFactory.conflict(ResponseMessages.GENERAL_COUNTRY.ALREADY_EXISTS)
  }

  const displayName = row.displayName || (row.code
    ? `${row.name} (${row.code})`
    : row.name);

  return prisma.generalCountry.create({
    data: {
      ...(hasId ? { id } : {}),
      name: row.name,
      code: row.code,
      displayName,
      ...(row.logo ? { logo: row.logo } : {}),
      isActive: row.isActive ?? true,
      isDeleted: row.isDeleted ?? false,
    },
  });
}



/**
 *  State
 */
export async function createGeneralState(prisma: PrismaService, row: any) {
  const country = await prisma.generalCountry.findFirst({
    where: { id: row.countryId, isDeleted: false },
  });

  if (!country) {
    return ResponseFactory.notFound(`Country not found = ${row.countryId}`);
  }

  const rawId = row.id ?? row.ID ?? row.Id;
  const id = typeof rawId === 'string' ? rawId.trim() : rawId;
  const hasId = Boolean(id);

  const existing = await prisma.generalState.findFirst({
    where: {
      OR: [
        ...(hasId ? [{ id }] : []),
        {
          countryId: row.countryId,
          name: row.name,
          code: row.code,
          isDeleted: false,
        },
      ],
    },
  });

  if (existing) {
    return ResponseFactory.conflict(
      `State already exists: ${row.name} (${row.code}) for country = ${row.countryId}`,
    );
  }

  const displayName = row.displayName || (row.code ? `${row.name} (${row.code})` : row.name);

  return prisma.generalState.create({
    data: {
      ...(hasId ? { id } : {}),
      countryId: row.countryId,
      name: row.name,
      code: row.code,
      displayName,
      isActive: row.isActive ?? true,
      isDeleted: row.isDeleted ?? false,
    },
  });
}

/**
 *  District
 */
export async function createGeneralDistrict(prisma: PrismaService, row: any) {
  const state = await prisma.generalState.findFirst({
    where: { id: row.stateId, isDeleted: false },
  });

  if (!state) {
    return ResponseFactory.notFound(`State not found for stateId=${row.stateId}`);
  }

  const rawId = row.id ?? row.ID ?? row.Id;
  const id = typeof rawId === 'string' ? rawId.trim() : rawId;
  const hasId = Boolean(id);

  const existing = await prisma.generalDistrict.findFirst({
    where: {
      OR: [
        ...(hasId ? [{ id }] : []),
        {
          stateId: row.stateId,
          name: row.name,
          isDeleted: false,
        },
      ],
    },
  });

  if (existing) {
    return ResponseFactory.conflict(
      `District already exists: ${row.name} for state=${row.stateId}`,
    );
  }

  const displayName = row.displayName || row.name;

  return prisma.generalDistrict.create({
    data: {
      ...(hasId ? { id } : {}),
      stateId: row.stateId,
      name: row.name,
      displayName,
      isActive: row.isActive ?? true,
      isDeleted: row.isDeleted ?? false,
    },
  });
}


/**
 *  City
 */
export async function createGeneralCity(prisma: PrismaService, row: any) {
  const district = await prisma.generalDistrict.findFirst({
    where: { id: row.districtId, isDeleted: false },
  });

  if (!district) {
    return ResponseFactory.notFound(`District not found for districtId=${row.districtId}`);
  }

  const rawId = row.id ?? row.ID ?? row.Id;
  const id = typeof rawId === 'string' ? rawId.trim() : rawId;
  const hasId = Boolean(id);

  const existing = await prisma.generalCity.findFirst({
    where: {
      OR: [
        ...(hasId ? [{ id }] : []),
        {
          districtId: row.districtId,
          name: row.name,
          isDeleted: false,
        },
      ],
    },
  });

  if (existing) {
    return ResponseFactory.conflict(
      `City already exists: ${row.name} for districtId=${row.districtId}`,
    );
  }

  const displayName = row.displayName || row.name;

  return prisma.generalCity.create({
    data: {
      ...(hasId ? { id } : {}),
      districtId: row.districtId,
      name: row.name,
      displayName,
      isActive: row.isActive ?? true,
      isDeleted: row.isDeleted ?? false,
    },
  });
}


/**
 *  Pin Code
 */
const verifiedCityCache = new Set<string>();

export async function createGeneralPinCode(prisma: PrismaService, row: any) {
  if (!verifiedCityCache.has(row.cityId)) {
    const city = await prisma.generalCity.findFirst({
      where: { id: row.cityId, isDeleted: false },
      select: { id: true },
    });

    if (!city) {
      return ResponseFactory.notFound(`City not found for cityId=${row.cityId}`);
    }
    verifiedCityCache.add(row.cityId);
  }

  const pincode = String(row.pincode ?? row.code ?? row.Pincode ?? "").trim();

  if (!pincode) {
    return ResponseFactory.notFound(`Invalid pincode value for row: ${JSON.stringify(row)}`);
  }

  const rawTaluk =
    row.taluk ??
    row.Taluk ??
    row.TALUK ??
    row.taulk ??
    row.Taulk ??
    row.TAULK ??
    row.talukName ??
    row.taluk_name ??
    row['Taluk Name'];
  const taluk = rawTaluk ? String(rawTaluk).trim() : null;

  const rawId = row.id ?? row.ID ?? row.Id;
  const id = typeof rawId === 'string' ? rawId.trim() : rawId;
  const hasId = Boolean(id);

  if (hasId) {
    const existing = await prisma.generalPincode.findFirst({
      where: { id },
    });

    if (existing) {
      return prisma.generalPincode.update({
        where: { id },
        data: {
          taluk: taluk ?? existing.taluk,
          cityId: row.cityId ?? existing.cityId,
          pincode: pincode || existing.pincode,
          isActive: row.isActive ?? existing.isActive,
          updatedBy: row.updatedBy ?? null,
        },
      });
    }
  } else {
    const existingByPincode = await prisma.generalPincode.findFirst({
      where: { cityId: row.cityId, pincode, isDeleted: false },
    });

    if (existingByPincode) {
      return prisma.generalPincode.update({
        where: { id: existingByPincode.id },
        data: {
          taluk: taluk ?? existingByPincode.taluk,
          isActive: row.isActive ?? existingByPincode.isActive,
          updatedBy: row.updatedBy ?? null,
        },
      });
    }
  }

  return prisma.generalPincode.create({
    data: {
      ...(hasId ? { id } : {}),
      cityId: row.cityId,
      pincode,
      taluk,
      isActive: row.isActive ?? true,
      isDeleted: row.isDeleted ?? false,
      createdBy: row.createdBy ?? null,
      updatedBy: row.updatedBy ?? null,
    },
  });
}




/**
 *  Financer List Master
 */
export async function createGeneralfinancerList(prisma: PrismaService, row: any) {
  const existing = await prisma.generalFinancerList.findFirst({
    where: {
      name: row.name,
      isDeleted: false,
    },
  });

  if (existing) {
     return ResponseFactory.conflict(`Financer already exists with name: ${row.name}`);
  }

  return prisma.generalFinancerList.create({
    data: {
      name: row.name,
      sortOrder: row.sortOrder ?? 0,
      isActive: row.isActive ?? true,

    },
  });
}


/**
 *  Addon
 */
export async function createGeneralAddonWithMapping(prisma: PrismaService, row: any) {
  const addon = await prisma.generalAddon.create({
    data: {
      name: row.name,
      description: row.description,
      autoApply: row.autoApply ?? false,
      mandatory: row.mandatory ?? false,
      isActive: row.isActive ?? true,
      motorCategoryId: row.motorCategoryId,
      ...(row.sortOrder !== undefined ? { sortOrder: Number(row.sortOrder) } : {}),
    } as any,
  });

  if (!row.productId) return ResponseFactory.notFound('Missing productId');
  if (!row.policyTypeId) return ResponseFactory.notFound('Missing policyTypeId');

  const product = await prisma.generalKeyValueStore.findUnique({ where: { id: row.productId } });
  if (!product) return ResponseFactory.notFound(`Product not found for productId=${row.productId}`);

  const policy = await prisma.generalKeyValueStore.findUnique({ where: { id: row.policyTypeId } });
  if (!policy) return ResponseFactory.notFound(`PolicyType not found for policyTypeId=${row.policyTypeId}`);


  await prisma.generalProductAddonMap.create({
    data: {
      productId: row.productId,
      addonId: addon.id,
      policyTypeId: row.policyTypeId,
    },
  });

  return addon;
}

/**
 *  Discount
 */
export async function createGeneralDiscountWithMapping(prisma: PrismaService, row: any) {
  const discount = await prisma.generalDiscount.create({
    data: {
      name: row.name,
      description: row.description,
      maxLimit: row.maxLimit ?? null,
      autoApply: row.autoApply ?? false,
      mandatory: row.mandatory ?? false,
      isActive: row.active ?? true,
            motorCategoryId: row.motorCategoryId 


    },
  });

  if (!row.productId) return ResponseFactory.notFound('Missing productId');
  if (!row.policyTypeId) return ResponseFactory.notFound('Missing policyTypeId');

  const product = await prisma.generalKeyValueStore.findUnique({ where: { id: row.productId } });
  if (!product) return ResponseFactory.notFound(`Product not found for productId=${row.productId}`);

  const policy = await prisma.generalKeyValueStore.findUnique({ where: { id: row.policyTypeId } });
  if (!policy) return ResponseFactory.notFound(`PolicyType not found for policyTypeId=${row.policyTypeId}`);


  await prisma.generalProductDiscountMap.create({
    data: {
      productId: row.productId,
      discountId: discount.id,
      policyTypeId: row.policyTypeId,
    },
  });

  return discount;
}

/**
 *  Motor RTO
 */
export async function createMotorRto(prisma: PrismaService, row: any) {
  const [city] = await Promise.all([
    prisma.generalCity.findFirst({ where: { id: row.cityId } }),
  ]);

  if (!city) return ResponseFactory.notFound(`City not found for cityId=${row.cityId}`);

  const [rtoRegion, rtoZone] = await Promise.all([
    prisma.motorKeyValueStore.findFirst({ where: { id: row.rtoRegionId } }),
    prisma.motorKeyValueStore.findFirst({ where: { id: row.rtoZoneId } }),
  ]);

  if (!rtoRegion) return ResponseFactory.notFound(`RTO Region not found for rtoRegionId=${row.rtoRegionId}`);
  if (!rtoZone) return ResponseFactory.notFound(`RTO Zone not found for rtoZoneId=${row.rtoZoneId}`);


  // Step 4: Create RTO
  return prisma.motorRto.create({
    data: {

      cityId: city.id,
      name: row.name,
      displayName: row.displayName ?? row.name,
      rtoCode: row.rtoCode,
      rtoRegionId: rtoRegion.id,
      rtoZoneId: rtoZone.id,
      isActive: row.isActive ?? true,

    },
  });
}
/**
 *  General Key Value Store
 */

export async function createGeneralKeyValue(prisma: PrismaService, row: any) {
  const category = await prisma.generalKeyValueCategory.findUnique({
    where: { id: row.categoryId },
  });

  if (!category) {
    return ResponseFactory.notFound(`GeneralKeyValueCategory not found for categoryId=${row.categoryId}`);
  }

  let parentKeyId: string | null = null;
  if (row.parentKeyId) {
    const parent = await prisma.generalKeyValueStore.findUnique({
      where: { id: row.parentKeyId },
      select: { id: true },
    });
    if (!parent) {
      return ResponseFactory.notFound(`Parent GeneralKeyValueStore not found for parentKeyId=${row.parentKeyId}`);
    }
    parentKeyId = parent.id;
  }



  return prisma.generalKeyValueStore.create({
    data: {
      keyName: row.keyName,
      categoryId: row.categoryId,
      parentKeyId,
      sortOrder: row.sortOrder ?? 0,
      isActive: row.isActive ?? true,
    },
  });
}

export async function createGeneralCoverageWithMapping(
  prisma: PrismaService,
  row: any
) {


  const coverageType = await prisma.generalKeyValueStore.findFirst({
    where: { keyName: row.coverageTypeKey },
  });
  if (!coverageType)
   return ResponseFactory.notFound(`CoverageType not found for keyName=${row.coverageTypeKey}`);

  const coverage = await prisma.generalCoverage.create({
    data: {
      name: row.name,
      description: row.description,
      coverageTypeId: coverageType.id,
      autoApply: row.autoApply ?? false,
      mandatory: row.mandatory ?? false,
      isActive: row.active ?? true,
            motorCategoryId: row.motorCategoryId 

    },
  });

  const product = await prisma.generalKeyValueStore.findFirst({
    where: { keyName: row.productKey },
  });
  if (!product) return ResponseFactory.notFound(`Product not found for keyName=${row.productKey}`);

  const policy = await prisma.generalKeyValueStore.findFirst({
    where: { keyName: row.policyTypeKey },
  });
  if (!policy) return ResponseFactory.notFound(`PolicyType not found for keyName=${row.policyTypeKey}`);



  await prisma.generalProductCoverageMap.create({
    data: {
      productId: product.id,
      coverageId: coverage.id,
      policyTypeId: policy.id,
    },
  });

  return coverage;
}

export async function createBranchWithAddress(
  prisma: PrismaService,
  rows: any[],
) {
  if (!rows || rows.length === 0) {
     return ResponseFactory.notFound('No branch records provided.');
  }

  const inputRows = Array.isArray(rows) ? rows : [rows];

  const results: { success: any[] } = { success: [] };

  for (const [index, row] of inputRows.entries()) {
    if (!row.branch || !row.address) {
       return ResponseFactory.notFound(`Row ${index + 1}: Missing branch or address data`);
    }

    const missingBranchFields: string[] = [];
    if (!row.branch.bankId) missingBranchFields.push('branch.bankId');
    if (!row.branch.name) missingBranchFields.push('branch.name');
    if (!row.address.addressLine1) missingBranchFields.push('address.addressLine1');
    if (!row.address.cityId) missingBranchFields.push('address.cityId');

    if (missingBranchFields.length > 0) {
      return ResponseFactory.notFound(
        `Row ${index + 1}: Missing required field(s): ${missingBranchFields.join(', ')}`
      );
    }

    // Validate bankId
    const bankExists = await prisma.generalBank.findUnique({
      where: { id: row.branch.bankId },
    });
    if (!bankExists) {
      return ResponseFactory.notFound(`Row ${index + 1}: Invalid bankId`);
    }

    // Validate cityId
    const cityExists = await prisma.generalCity.findUnique({
      where: { id: row.address.cityId },
    });
    if (!cityExists) {
       return ResponseFactory.notFound(`Row ${index + 1}: Invalid cityId`);
    }

    // Validate pincodeId if provided
    if (row.address.pincodeId) {
      const pincodeExists = await prisma.generalPincode.findUnique({
        where: { id: row.address.pincodeId },
      });
      if (!pincodeExists) {
         return ResponseFactory.notFound(`Row ${index + 1}: Invalid pincodeId`);
      }
    }

    // Check if branch already exists
    const existingBranch = await prisma.generalBankBranch.findFirst({
      where: {
        bankId: row.branch.bankId,
        name: row.branch.name,
        code: row.branch.code ?? '',
      },
    });
    if (existingBranch) {
       return ResponseFactory.conflict(`Row ${index + 1}: Branch already exists`);
    }

    // Insert data in transaction
    const data = await prisma.$transaction(async (tx) => {
      const address = await tx.generalAddress.create({
        data: {
          addressLine1: row.address.addressLine1,
          addressLine2: row.address.addressLine2 ?? null,
          landmark: row.address.landmark ?? null,
          pincodeId: row.address.pincodeId ?? null,
          cityId: row.address.cityId,
          latitude: row.address.latitude ?? null,
          longitude: row.address.longitude ?? null,
        },
      });

      const branch = await tx.generalBankBranch.create({
        data: {
          bankId: row.branch.bankId,
          name: row.branch.name,
          code: row.branch.code ?? '',
          isActive: row.branch.isActive ?? true,
        },
      });

      let entityType = await tx.generalEntityType.findFirst({
        where: { name: 'Branch' },
      });

      entityType ??= await tx.generalEntityType.create({
        data: {
          name: 'Branch',
          description: 'Branch entity',
          isActive: true,
        },
      });

      await tx.generalAddressMapping.create({
        data: {
          addressId: address.id,
          entityId: branch.id,
          entityTypeId: entityType.id,
        },
      });

      if (row.contacts && row.contacts.length > 0) {
        const contacts = row.contacts.map((c: any) => ({
          entityTypeId: entityType.id,
          entityId: branch.id,
          value: c.value,
          contactType: c.contactType ?? 'OTHER',
          primary: c.primary ?? false,
          isActive: c.isActive ?? true,
        }));

        await tx.generalContact.createMany({ data: contacts });
      }

      return { branch, address };
    });

    results.success.push(data);
  }

  return results;
}



export async function createGeneralBank(prisma: PrismaService, row: any) {
  const existing = await prisma.generalBank.findFirst({
    where: { name: row.name, isDeleted: false },
  });

  if (existing) {
    return ResponseFactory.conflict(ResponseMessages.GENERALBANK.ALREADY_EXISTS);
  }

  return prisma.generalBank.create({
    data: {
      name: row.name,
      logo: row.logo ?? null,
      isActive: row.isActive ?? true,
      isDeleted: false,
      createdBy: row.createdBy ?? null,
    },
  });
}

export async function createInsurerMaster(prisma: any, row: any) {
  const existing = await prisma.generalInsurer.findFirst({
    where: {
      companyName: row.companyName,
      isDeleted: false,
    },
  });

  if (existing) {
    return ResponseFactory.conflict(
      `Insurer with name "${row.companyName}" already exists`
    );
  }

  const newInsurer = await prisma.generalInsurer.create({
    data: {
      companyName: row.companyName,
      companyCode: row.companyCode,
      companyType: row.companyType,
      logo: row.logo ?? null,
      websiteUrl: row.websiteUrl ?? null,
      sortOrder: row.sortOrder ?? 0,
      isActive: row.isActive ?? true,
      isDeleted: false,
      createdBy: row.createdBy ?? "system",
      createdAt: new Date(),
    },
  });

  return newInsurer;
}

export async function createmake(prisma: any, row: any) {
  if (!row.name) {
    return ResponseFactory.conflict("Make name is required");
  }

  const existing = await prisma.motorMake.findFirst({
    where: {
      name: row.name,
      isDeleted: false,
    },
  });

  if (existing) {
    return ResponseFactory.conflict(
      `Make with name "${row.name}" already exists`
    );
  }

  const newMake = await prisma.motorMake.create({
    data: {
      id : row.id,
      name: row.name,
      logo: row.logo ?? null,
      isActive: row.isActive ?? true,
      isDeleted: false,
      createdBy: row.createdBy ?? "system",
      createdAt: row.createdAt ?? new Date(),
    },
  });

  return newMake;
}

export async function createmodel(prisma: any, row: any) {
  if (!row.name || !row.motorMakeId || !row.motorCategoryId) {
    return ResponseFactory.conflict("Missing required fields for model");
  }

  const make = await prisma.motorMake.findFirst({
    where: { id: row.motorMakeId, isDeleted: false },
  });
  if (!make) {
    return ResponseFactory.notFound(`Motor make not found for id "${row.motorMakeId}"`);
  }

  const category = await prisma.generalKeyValueStore.findFirst({
    where: { id: row.motorCategoryId, isDeleted: false },
  });
  if (!category) {
    return ResponseFactory.notFound(`Motor category not found for id "${row.motorCategoryId}"`);
  }

  const existing = await prisma.motorModel.findFirst({
    where: {
      id : row.id,
      name: row.name,
      motorMakeId: row.motorMakeId,
      isDeleted: false,
    },
  });

  if (existing) {
    return ResponseFactory.conflict(
      `Model "${row.name}" already exists for make "${row.motorMakeId}"`
    );
  }

  const newModel = await prisma.motorModel.create({
    data: {
      name: row.name,
      motorMakeId: row.motorMakeId,
      motorCategoryId: row.motorCategoryId,
      isActive: row.isActive ?? true,
      isDeleted: false,
      createdBy: row.createdBy ?? "system",
      createdAt: new Date(),
    },
  });

  return newModel;
}

export async function createVariant(prisma: any, row: any) {
  try {
    if (!row.name || !row.motorModelId || !row.motorCategoryId) {
      return ResponseFactory.notFound("Missing required fields for variant");
    }

    const model = await prisma.motorModel.findFirst({
      where: { id: row.motorModelId, isDeleted: false },
    });
    if (!model) {
      return ResponseFactory.notFound(
        `Motor model not found for id "${row.motorModelId}"`
      );
    }

    const category = await prisma.generalKeyValueStore.findFirst({
      where: { id: row.motorCategoryId, isDeleted: false },
    });
    if (!category) {
      return ResponseFactory.notFound(
        `Motor category not found for id "${row.motorCategoryId}"`
      );
    }

    const existing = await prisma.motorVariant.findFirst({
      where: {
        id : row.id,
        name: row.name,
        motorModelId: row.motorModelId,
        isDeleted: false,
      },
    });

    if (existing) {
      return ResponseFactory.conflict(
        `Variant "${row.name}" already exists for model "${row.motorModelId}"`
      );
    }

    const newVariant = await prisma.motorVariant.create({
      data: {
        name: row.name,
        motorModelId: row.motorModelId,
        motorCategoryId: row.motorCategoryId,
        fuelTypeId: row.fuelTypeId ?? null,
        bodyTypeId: row.bodyTypeId,
        bodyStyleId: row.bodyStyleId,
        engineCapacity:row.engineCapacity,
        seatCapacity: row.seatCapacity,
        carryingCapacity: row.carryingCapacity,
        normalizedMmv:row.normalizedMmv,
        iibCode: row.iibCode,
        wheels: row.wheels,
        launchYear: row.launchYear,
        isActive: row.isActive ?? true,
        isDeleted: false,
        createdBy: row.createdBy ?? "system",
        createdAt: new Date(),
      },
    });

    return newVariant;
  } catch (error) {
    console.log(error, "err")
  }
}

export async function createGeneralKeyValueCategory(prisma: any, row: any) {
  if (!row.categoryName) {
    return ResponseFactory.notFound(`categoryName is required`);
  }
  if (!row.code) {
    return ResponseFactory.notFound(`code is required`);
  }

  const existing = await prisma.generalKeyValueCategory.findFirst({
    where: {
      OR: [
        { categoryName: row.categoryName, isDeleted: false },
        { code: row.code, isDeleted: false },
      ],
    },
  });

  if (existing) {
    return ResponseFactory.conflict(`Category "${row.categoryName}" already exists`);
  }

  const newCategory = await prisma.generalKeyValueCategory.create({
    data: {
      categoryName: row.categoryName,
      code: row.code,
      description: row.description ?? null,
      isActive: row.isActive ?? true,
      isDeleted: false,
      createdBy: row.createdBy ?? "system",
    },
  });

  if (row.parentCategoryId) {
    if (row.parentCategoryId === newCategory.id) {
      return ResponseFactory.notFound(`Category cannot be parent of itself`);
    }

    const parentExists = await prisma.generalKeyValueCategory.findFirst({
      where: {
        id: row.parentCategoryId,
        isDeleted: false,
      },
    });

    if (!parentExists) {
      return ResponseFactory.notFound(`Parent category not found: ${row.parentCategoryId}`);
    }

    const descendants: string[] = [];
    const queue: string[] = [newCategory.id];

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const children = await prisma.generalCategoryRelation.findMany({
        where: { parentCategoryId: currentId, isActive: true },
      });

      for (const child of children) {
        if (!descendants.includes(child.childCategoryId)) {
          descendants.push(child.childCategoryId);
          queue.push(child.childCategoryId);
        }
      }
    }

    if (descendants.includes(row.parentCategoryId)) {
      return ResponseFactory.notFound(
        `Circular relation detected: cannot assign parentCategoryId=${row.parentCategoryId}`
      );
    }

    await prisma.generalCategoryRelation.create({
      data: {
        childCategoryId: newCategory.id,
        parentCategoryId: row.parentCategoryId,
        isActive: true,
        createdBy: row.createdBy ?? "system",
      },
    });
  }

  return newCategory;
}

export async function createMotorKeyValueCategory(prisma: any, row: any) {
  if (!row.categoryName) {
    return ResponseFactory.notFound(`categoryName is required`);
  }
  if (!row.code) {
    return ResponseFactory.notFound(`code is required`);
  }

  const existing = await prisma.motorKeyValueCategory.findFirst({
    where: {
      OR: [
        { categoryName: row.categoryName, isDeleted: false },
        { code: row.code, isDeleted: false },
      ],
    },
  });

  if (existing) {
   return ResponseFactory.conflict(`Category "${row.categoryName}" already exists`);
  }

  const newCategory = await prisma.motorKeyValueCategory.create({
    data: {
      categoryName: row.categoryName,
      code: row.code,
      description: row.description ?? null,
      isActive: row.isActive ?? true,
      isDeleted: false,
      createdBy: row.createdBy ?? "system",
    },
  });

  if (row.parentCategoryId) {
    if (row.parentCategoryId === newCategory.id) {
      return ResponseFactory.notFound(`Category cannot be parent of itself`);
    }

    const parentExists = await prisma.motorKeyValueCategory.findFirst({
      where: {
        id: row.parentCategoryId,
        isDeleted: false,
      },
    });

    if (!parentExists) {
      return ResponseFactory.notFound(`Parent category not found: ${row.parentCategoryId}`);
    }

    const descendants: string[] = [];
    const queue: string[] = [newCategory.id];

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const children = await prisma.generalCategoryRelation.findMany({
        where: { parentCategoryId: currentId, isActive: true },
      });

      for (const child of children) {
        if (!descendants.includes(child.childCategoryId)) {
          descendants.push(child.childCategoryId);
          queue.push(child.childCategoryId);
        }
      }
    }

    if (descendants.includes(row.parentCategoryId)) {
      return ResponseFactory.notFound(
        `Circular relation detected: cannot assign parentCategoryId=${row.parentCategoryId}`
      );
    }

    await prisma.motorCategoryRelation.create({
      data: {
        childCategoryId: newCategory.id,
        parentCategoryId: row.parentCategoryId,
        isActive: true,
        createdBy: row.createdBy ?? "system",
      },
    });
  }

  return newCategory;
}

export async function createGeneralDocument(prisma: PrismaService, row: any) {
  const entityType = await prisma.generalEntityType.findUnique({
    where: { id: row.entityTypeId },
  });

  if (!entityType) {
    return ResponseFactory.notFound(`GeneralEntityType not found for entityTypeId=${row.entityTypeId}`);
  }

  return prisma.generalDocument.create({
    data: {
      entityTypeId: row.entityTypeId,
      entityId: row.entityId,
      documentType: row.documentType,
      title: row.title,
      uin: row.uin ?? null,
      version: row.version ?? null,
      language: row.language ?? "en",
      fileUrl: row.fileUrl,
      fileSizeBytes: row.fileSizeBytes ? parseInt(row.fileSizeBytes, 10) : null,
      effectiveFrom: row.effectiveFrom ? new Date(row.effectiveFrom) : null,
      effectiveTo: row.effectiveTo ? new Date(row.effectiveTo) : null,
      sortOrder: row.sortOrder ? parseInt(row.sortOrder, 10) : 0,
      isActive: row.isActive ?? true,
      createdBy: row.createdBy ?? "system",
    },
  });
}



