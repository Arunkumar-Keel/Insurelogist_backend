import { generateIplId } from "@app/shared/utils/iplIdGenerator";
import { PrismaService } from "../prisma/prisma.service";
import { checkExistence } from "../config/common/utils/prisma-utils";
import { RpcException } from "@nestjs/microservices";
import { handlePrismaError } from "@app/shared/helpers/prisma-error.helper";

export async function createBodyStyle(prisma: PrismaService, row: any) {
  const bodyType = await prisma.motorBodyType.findUnique({
    where: { iplBodyTypeId: row.iplBodyTypeId },
  });

  if (!bodyType) {
    throw new Error(`MotorBodyType not found for iplBodyTypeId=${row.iplBodyTypeId}`);
  }

  return prisma.motorBodyStyle.create({
    data: {
      iplBodyStyleId: row.iplBodyStyleId,
      name: row.name,
      iplBodyTypeId: row.iplBodyTypeId,
      motorBodyTypeId: bodyType.id,
      active: row.active ?? true,
      deleted: row.deleted ?? false,
      createdBy: row.createdBy,
    },
  });
}

export async function createBodyType(prisma: PrismaService, row: any) {
  const iplBodyTypeId = await generateIplId({
    prefixSource: row.name,
    model: prisma.generalCountry,
    fieldName: 'iplBodyTypeId',
  });
  return prisma.motorBodyType.create({
    data: {
      iplBodyTypeId: iplBodyTypeId,
      name: row.name,
      active: row.active ?? true,
      createdBy: 'user001',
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
    throw new Error(`MotorKeyValueCategory not found for categoryId=${row.categoryId}`);
  }

  let parentKeyId: string | null = null;
  if (row.parentKeyId) {
    const parent = await prisma.motorKeyValueStore.findUnique({
      where: { id: row.parentKeyId },
      select: { id: true },
    });

    if (!parent) {
      throw new Error(`Parent MotorKeyValueStore not found for parentKeyId=${row.parentKeyId}`);
    }
    parentKeyId = parent.id;
  }

  const iplId = await generateIplId({
    prefixSource: row.keyName,
    model: prisma.motorKeyValueStore,
    fieldName: 'iplId',
  });

  return prisma.motorKeyValueStore.create({
    data: {
      iplId,
      keyName: row.keyName,
      categoryId: row.categoryId,
      parentKeyId,
      sortOrder: row.sortOrder ?? 0,
      active: row.active ?? true,
      deleted: row.deleted ?? false,
      createdBy: row.createdBy,
    },
  });
}

/**
 *  Country
 */

export async function createGeneralCountry(prisma: PrismaService, row: any) {
  const displayName = row.code
    ? `${row.name} - ${row.code}`
    : row.name;

  const iplCountryId = await generateIplId({
    prefixSource: row.name,
    model: prisma.generalCountry,
    fieldName: 'iplCountryId',
  });

  return prisma.generalCountry.create({
    data: {
      iplCountryId,
      name: row.name,
      code: row.code,
      displayName,
      active: row.active ?? true,
      deleted: row.deleted ?? false,
      createdBy: row.createdBy,
    },
  });
}



/**
 *  State
 */
export async function createGeneralState(prisma: PrismaService, row: any) {
  console.log(row, "rowww")
  const country = await prisma.generalCountry.findFirst({
    where: { iplCountryId: row.iplCountryId },
  });

  if (!country) {
    throw new Error(`Country not found for iplCountryId=${row.iplCountryId}`);
  }

  const iplStateId = await generateIplId({
    prefixSource: row.code || row.name,
    model: prisma.generalState,
    fieldName: "iplStateId",
  });

  const displayName = row.code ? `${row.name} - ${row.code}` : row.name;

  return prisma.generalState.create({
    data: {
      iplStateId,
      iplCountryId: row.iplCountryId,
      countryId: country.id,
      name: row.name,
      code: row.code,
      displayName,
      active: row.active ?? true,
      deleted: row.deleted ?? false,
      createdBy: row.createdBy,
    },
  });
}

/**
 *  District
 */
export async function createGeneralDistrict(prisma: PrismaService, row: any) {
  const state = await prisma.generalState.findFirst({
    where: { iplStateId: row.iplStateId },
  });

  if (!state) {
    throw new Error(`State not found for iplStateId=${row.iplStateId}`);
  }

  const iplDistrictId = await generateIplId({
    prefixSource: row.name,
    model: prisma.generalDistrict,
    fieldName: "iplDistrictId",
  });

  const displayName = row.name;

  return prisma.generalDistrict.create({
    data: {
      iplDistrictId,
      iplStateId: row.iplStateId,
      stateId: state.id,
      name: row.name,
      displayName,
      active: row.active ?? true,
      deleted: row.deleted ?? false,
      createdBy: row.createdBy,
    },
  });
}

/**
 *  City
 */
export async function createGeneralCity(prisma: PrismaService, row: any) {
  const district = await prisma.generalDistrict.findFirst({
    where: { iplDistrictId: row.iplDistrictId },
  });

  if (!district) {
    throw new Error(`District not found for iplDistrictId=${row.iplDistrictId}`);
  }

  const iplCityId = await generateIplId({
    prefixSource: row.name,
    model: prisma.generalCity,
    fieldName: "iplCityId",
  });

  const displayName = row.name;

  return prisma.generalCity.create({
    data: {
      iplCityId,
      iplDistrictId: row.iplDistrictId,
      districtId: district.id,
      name: row.name,
      displayName,
      active: row.active ?? true,
      deleted: row.deleted ?? false,
      createdBy: row.createdBy,
    },
  });
}

/**
 *  Pin Code
 */
export async function createGeneralPinCode(prisma: PrismaService, row: any) {
  const [city, district, state, country] = await Promise.all([
    prisma.generalCity.findFirst({ where: { iplCityId: row.iplCityId } }),
    prisma.generalDistrict.findFirst({ where: { iplDistrictId: row.iplDistrictId } }),
    prisma.generalState.findFirst({ where: { iplStateId: row.iplStateId } }),
    prisma.generalCountry.findFirst({ where: { iplCountryId: row.iplCountryId } }),
  ]);

  if (!city) throw new Error(`City not found for iplCityId=${row.iplCityId}`);
  if (!district) throw new Error(`District not found for iplDistrictId=${row.iplDistrictId}`);
  if (!state) throw new Error(`State not found for iplStateId=${row.iplStateId}`);
  if (!country) throw new Error(`Country not found for iplCountryId=${row.iplCountryId}`);
 const iplPincodeId = await generateIplId({
    prefixSource: row.name,
    model: prisma.generalPinCode,
    fieldName: "iplPincodeId",
  });
  return prisma.generalPinCode.create({
    data: {
      iplPincodeId,
      iplCityId: row.iplCityId,
      cityId: city.id,
      iplDistrictId: row.iplDistrictId,
      districtId: district.id,
      iplStateId: row.iplStateId,
      stateId: state.id,
      iplCountryId: row.iplCountryId,
      countryId: country.id,
      pincode: row.pincode,
      active: row.active ?? true,
      deleted: row.deleted ?? false,
      createdBy: row.createdBy,
    },
  });
}

/**
 *  Financer List Master
 */
export async function createGeneralfinancerList(prisma: PrismaService, row: any) {
  const iplFinancerId = await generateIplId({
    prefixSource: row.name,
    model: prisma.generalFinancerList,
    fieldName: 'iplFinancerId',
  });

  return prisma.generalFinancerList.create({
    data: {
      iplFinancerId,
      name: row.name,
      sortOrder: row.sortOrder ?? 0,
      active: row.active ?? true,

    },
  });
}


/**
 *  Addon
 */
export async function createGeneralAddonWithMapping(prisma: PrismaService, row: any) {
  // Step 1: Create Addon
  const iplAddonId = await generateIplId({
    prefixSource: row.name,
    model: prisma.generalAddon,
    fieldName: 'iplAddonId',
  });

  const addon = await prisma.generalAddon.create({
    data: {
      iplAddonId,
      name: row.name,
      description: row.description,
      autoApply: row.autoApply ?? false,
      mandatory: row.mandatory ?? false,
      active: row.active ?? true,

    },
  });

  // Step 2: Validate FK references for mapping
  if (!row.productId) throw new Error('Missing productId');
  if (!row.policyTypeId) throw new Error('Missing policyTypeId');

  const product = await prisma.generalKeyValueStore.findUnique({ where: { id: row.productId } });
  if (!product) throw new Error(`Product not found for productId=${row.productId}`);

  const policy = await prisma.generalKeyValueStore.findUnique({ where: { id: row.policyTypeId } });
  if (!policy) throw new Error(`PolicyType not found for policyTypeId=${row.policyTypeId}`);

  // Step 3: Create Product-Addon mapping
  const iplProductId = await generateIplId({
    prefixSource: 'AP',
    model: prisma.generalProductAddonMap,
    fieldName: 'iplProductId',
  });

  await prisma.generalProductAddonMap.create({
    data: {
      iplProductId,
      productId: row.productId,
      addonId: addon.id,
      policyTypeId: row.policyTypeId,
      iplPolicyTypeId: row.iplPolicyTypeId ?? '',
    },
  });

  return addon;
}

/**
 *  Discount
 */
export async function createGeneralDiscountWithMapping(prisma: PrismaService, row: any) {
  // Step 1: Create Discount
  const iplDiscountId = await generateIplId({
    prefixSource: row.name,
    model: prisma.generalDiscount,
    fieldName: 'iplDiscountId',
  });

  const discount = await prisma.generalDiscount.create({
    data: {
      iplDiscountId,
      name: row.name,
      description: row.description,
      maxLimit: row.maxLimit ?? null,
      autoApply: row.autoApply ?? false,
      mandatory: row.mandatory ?? false,
      active: row.active ?? true,

    },
  });

  // Step 2: Validate FK references for mapping
  if (!row.productId) throw new Error('Missing productId');
  if (!row.policyTypeId) throw new Error('Missing policyTypeId');

  const product = await prisma.generalKeyValueStore.findUnique({ where: { id: row.productId } });
  if (!product) throw new Error(`Product not found for productId=${row.productId}`);

  const policy = await prisma.generalKeyValueStore.findUnique({ where: { id: row.policyTypeId } });
  if (!policy) throw new Error(`PolicyType not found for policyTypeId=${row.policyTypeId}`);

  // Step 3: Create Product-Discount mapping
  const iplProductId = await generateIplId({
    prefixSource: 'DP',
    model: prisma.generalProductDiscountMap,
    fieldName: 'iplProductId',
  });

  await prisma.generalProductDiscountMap.create({
    data: {
      iplProductId,
      productId: row.productId,
      discountId: discount.id,
      policyTypeId: row.policyTypeId,
      iplPolicyTypeId: row.iplPolicyTypeId ?? '',
    },
  });

  return discount;
}

/**
 *  Motor RTO
 */
export async function createMotorRto(prisma: PrismaService, row: any) {
  // Step 1: Fetch City, District, State
  const [city, district, state] = await Promise.all([
    prisma.generalCity.findFirst({ where: { iplCityId: row.iplCityId } }),
    prisma.generalDistrict.findFirst({ where: { iplDistrictId: row.iplDistrictId } }),
    prisma.generalState.findFirst({ where: { iplStateId: row.iplStateId } }),
  ]);

  if (!city) throw new Error(`City not found for iplCityId=${row.iplCityId}`);
  if (!district) throw new Error(`District not found for iplDistrictId=${row.iplDistrictId}`);
  if (!state) throw new Error(`State not found for iplStateId=${row.iplStateId}`);

  // Step 2: Fetch RTO Region & Zone
  const [rtoRegion, rtoZone] = await Promise.all([
    prisma.motorKeyValueStore.findFirst({ where: { id: row.rtoRegionId } }),
    prisma.motorKeyValueStore.findFirst({ where: { id: row.rtoZoneId } }),
  ]);

  if (!rtoRegion) throw new Error(`RTO Region not found for rtoRegionId=${row.rtoRegionId}`);
  if (!rtoZone) throw new Error(`RTO Zone not found for rtoZoneId=${row.rtoZoneId}`);

  // Step 3: Generate IPL RTO ID
  const iplRtoId = await generateIplId({
    prefixSource: row.rtoCode || row.name,
    model: prisma.motorRto,
    fieldName: 'iplRtoId',
  });

  // Step 4: Create RTO
  return prisma.motorRto.create({
    data: {
      iplRtoId,
      iplCityId: row.iplCityId,
      iplDistrictId: row.iplDistrictId,
      iplStateId: row.iplStateId,
      cityId: city.id,
      districtId: district.id,
      stateId: state.id,
      name: row.name,
      displayName: row.displayName ?? row.name,
      rtoCode: row.rtoCode,
      rtoRegionId: rtoRegion.id,
      iplRtoRegionId: row.iplRtoRegionId ?? '',
      rtoZoneId: rtoZone.id,
      iplRtoZoneId: row.iplRtoZoneId ?? '',
      active: row.active ?? true,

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
    throw new Error(`GeneralKeyValueCategory not found for categoryId=${row.categoryId}`);
  }

  let parentKeyId: string | null = null;
  if (row.parentKeyId) {
    const parent = await prisma.generalKeyValueStore.findUnique({
      where: { id: row.parentKeyId },
      select: { id: true },
    });
    if (!parent) {
      throw new Error(`Parent GeneralKeyValueStore not found for parentKeyId=${row.parentKeyId}`);
    }
    parentKeyId = parent.id;
  }

  const iplId = await generateIplId({
    prefixSource: row.keyName,
    model: prisma.generalKeyValueStore,
    fieldName: 'iplId',
  });

  return prisma.generalKeyValueStore.create({
    data: {
      iplId,
      keyName: row.keyName,
      categoryId: row.categoryId,
      parentKeyId,
      sortOrder: row.sortOrder ?? 0,
      active: row.active ?? true,
    },
  });
}


export async function createGeneralCoverageWithMapping(
  prisma: PrismaService,
  row: any
) {
  const iplCoverageId = await generateIplId({
    prefixSource: row.name,
    model: prisma.generalCoverage,
    fieldName: 'iplCoverageId',
  });

  const coverageType = await prisma.generalKeyValueStore.findFirst({
    where: { keyName: row.coverageTypeKey },
  });
  if (!coverageType)
    throw new Error(`CoverageType not found for keyName=${row.coverageTypeKey}`);

  const coverage = await prisma.generalCoverage.create({
    data: {
      iplCoverageId,
      name: row.name,
      description: row.description,
      coverageTypeId: coverageType.id,
      iplCoverageTypeId: row.iplCoverageTypeId,
      autoApply: row.autoApply ?? false,
      mandatory: row.mandatory ?? false,
      active: row.active ?? true,
    },
  });

  const product = await prisma.generalKeyValueStore.findFirst({
    where: { keyName: row.productKey },
  });
  if (!product) throw new Error(`Product not found for keyName=${row.productKey}`);

  const policy = await prisma.generalKeyValueStore.findFirst({
    where: { keyName: row.policyTypeKey },
  });
  if (!policy) throw new Error(`PolicyType not found for keyName=${row.policyTypeKey}`);

  const iplProductId = await generateIplId({
    prefixSource: 'CP',
    model: prisma.generalProductCoverageMap,
    fieldName: 'iplProductId',
  });

  await prisma.generalProductCoverageMap.create({
    data: {
      iplProductId,
      productId: product.id,
      coverageId: coverage.id,
      policyTypeId: policy.id,
      iplPolicyTypeId: policy.iplId ?? '',
    },
  });

  return coverage;
}

export async function createBranchWithAddress(prisma: PrismaService, row: any) {
  if (!row.branch || !row.address) {
    throw new RpcException('Invalid row structure: Missing branch or address section');
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const bank = await checkExistence(tx.generalBank, { iplBankId: row.branch.iplBankId }, 'Bank');
      await checkExistence(tx.generalPinCode, { id: row.address.pinCodeId }, 'PinCode');
      await checkExistence(tx.generalCity, { id: row.address.cityId }, 'City');
      await checkExistence(tx.generalDistrict, { id: row.address.districtId }, 'District');
      await checkExistence(tx.generalState, { id: row.address.stateId }, 'State');
      await checkExistence(tx.generalCountry, { id: row.address.countryId }, 'Country');
      await checkExistence(tx.generalEntityType, { id: '1' }, 'EntityType');

      const address = await tx.generalAddress.create({
        data: {
          addressLine1: row.address.addressLine1,
          addressLine2: row.address.addressLine2,
          landmark: row.address.landmark,
          pinCodeId: row.address.pinCodeId,
          cityId: row.address.cityId,
          districtId: row.address.districtId,
          stateId: row.address.stateId,
          countryId: row.address.countryId,
          latitude: row.address.latitude,
          longitude: row.address.longitude,
          createdBy: 'user001',
        },
      });

      const iplBankBranchId = await generateIplId({
        prefixSource: row.branch.name,
        model: tx.generalBankBranch,
        fieldName: 'iplBankBranchId',
      });

      const branch = await tx.generalBankBranch.create({
        data: {
          iplBankBranchId,
          iplBankId: row.branch.iplBankId,
          bankId: bank.id,
          name: row.branch.name,
          code: row.branch.code,
          active: row.branch.active ?? true,
          createdBy: 'user001',
        },
      });

      await tx.generalAddressMapping.create({
        data: {
          addressId: address.id,
          entityId: branch.id,
          entityTypeId: '1',
          createdBy: 'user001',
        },
      });

      return { branch, address };
    });
  } catch (error: any) {
        handlePrismaError(error, 'GeneralBankBranch');
throw new RpcException({ message: 'All rows failed', details: error });
  }
}




