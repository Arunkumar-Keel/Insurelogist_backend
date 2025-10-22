import { PrismaService } from "../prisma/prisma.service";
import { InsurerValidationService } from "@app/shared/validation/validation.service";

export async function createInsurerCountry(prisma: PrismaService, validationService: InsurerValidationService, row: any) {
  await validationService.verifyInsurer(row.iplInsurerId);

  await validationService.verifyCountry(row.iplCountryId);

  return prisma.insurerCountry.create({
    data: {
      iplInsurerId: row.iplInsurerId,
      iplCountryId: row.iplCountryId,
      insurerCountryId: row.insurerCountryId,
      name: row.name,
      code: row.code,
      active: row.active ?? true,
    },
  });
}

export async function createInsurerState(prisma: PrismaService, row: any) {


  return await prisma.insurerState.create({
    data: {
      iplInsurerId: row.iplInsurerId,
      iplStateId: row.iplStateId,
      insurerCountryId: row.insurerCountryId,
      countryId: row.countryId,
      insurerStateId: row.insurerStateId,
      name: row.name,
      code: row.code,
      active: row.active ?? true,
    },
  });

}

export async function createInsurerDistrict(prisma: PrismaService, row: any) {
  return await prisma.insurerDistrict.create({
    data: {
      iplInsurerId: row.iplInsurerId,
      iplDistrictId: row.iplDistrictId,
      insurerStateId: row.insurerStateId,
      stateId: row.stateId,
      insurerDistrictId: row.insurerDistrictId,
      name: row.name,
      active: row.active ?? true,

    },
  });
}

export async function createInsurerCity(prisma: PrismaService, row: any) {
  return await prisma.insurerCity.create({
    data: {
      iplInsurerId: row.iplInsurerId,
      iplCityId: row.iplCityId,
      insurerDistrictId: row.insurerDistrictId,
      districtId: row.districtId,
      insurerCityId: row.insurerCityId,
      name: row.name,
      active: row.active ?? true,
    },
  });
}

export async function createInsurerPinCode(prisma: PrismaService, row: any) {
  return await prisma.insurerPinCode.create({
    data: {
      iplInsurerId: row.iplInsurerId,
      iplPincodeId: row.iplPincodeId,
      insurerCityId: row.insurerCityId,
      cityId: row.cityId,
      insurerDistrictId: row.insurerDistrictId,
      districtId: row.districtId,
      insurerStateId: row.insurerStateId,
      stateId: row.stateId,
      insurerCountryId: row.insurerCountryId,
      countryId: row.countryId,
      pinCode: row.pinCode,
      active: row.active ?? true,
    },
  });
}

export async function createInsurerRTO(prisma: PrismaService, row: any) {

  return await prisma.insurerRto.create({
    data: {
      iplInsurerId: row.iplInsurerId,
      iplRtoId: row.iplRtoId,
      insurerRtoId: row.insurerRtoId,
      rtoCode: row.rtoCode,
      rtoName: row.rtoName,
      rtoRegionId: row.rtoRegionId,
      insurerZoneId: row.insurerZoneId,
      insurerRtoRegionId: row.insurerRtoRegionId,
      rtoZoneId: row.rtoZoneId,
      insurerCityId: row.insurerCityId,
      cityId: row.cityId,
      insurerDistrictId: row.insurerDistrictId,
      districtId: row.districtId,
      insurerStateId: row.insurerStateId,
      stateId: row.stateId,
    },
  });
}

export async function createInsurerAddon(prisma: PrismaService, validationService: InsurerValidationService, row: any) {
  await validationService.verifyInsurer(row.iplInsurerId);

  await validationService.verifyAddon(row.iplAddonId);
  return prisma.insurerAddon.create({
    data: {
      iplInsurerId: row.iplInsurerId,
      iplAddonId: row.iplAddonId,
      name: row.name,
      insAddonId: row.insAddonId,
      active: row.active ?? true,
    },
  });
}

export async function createInsurerDiscount(
  prisma: PrismaService,
  row: any
) {

  const discount = await prisma.insurerDiscount.create({
    data: {
      iplInsurerId: row.iplInsurerId,
      iplDiscountId: row.iplDiscountId,
      name: row.name,
      insDiscountId: row.insDiscountId,
      active: row.active ?? true,
    },
  });

  if (row.internalProductId || row.internalPolicyTypeId) {
    await prisma.insurerDiscountMap.create({
      data: {
        insurerDiscountId: discount.id,
        internalProductId: row.internalProductId ?? "", 
        iplProductId: row.iplProductId ?? "",
        internalPolicyTypeId: row.internalPolicyTypeId ?? "",
        iplPolicyTypeId: row.iplPolicyTypeId ?? "",
      },
    });
  }

  return discount;
}

