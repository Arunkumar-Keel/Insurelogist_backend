import { PrismaService } from "../prisma/prisma.service";
import { InsurerValidationService } from "@app/shared/validation/validation.service";

export async function createInsurerCountry(prisma: PrismaService, validationService: InsurerValidationService, row: any) {
  await validationService.verifyInsurer(row.iplInsurerId);

  await validationService.verifyCountry(row.iplCountryId);

  return prisma.insurerCountry.create({
    data: {
      gInsurerId: row.gInsurerId,
      gCountryId: row.gCountryId,
      countryCode: row.countryCode,
      name: row.name,
      code: row.code,
      isActive: row.isActive ?? true,
    },
  });
}

export async function createInsurerState(prisma: PrismaService, row: any) {


  return await prisma.insurerState.create({
    data: {
      gInsurerId: row.gInsurerId,
      gStateId: row.gStateId,
      code: row.code,
      name: row.name,
      stateCode: row.stateCode,
      iCountryId: row.iCountryId,
      isActive: row.isActive ?? true,
    },
  });

}

export async function createInsurerDistrict(prisma: PrismaService, row: any) {
  return await prisma.insurerDistrict.create({
    data: {
      gInsurerId: row.gInsurerId,
      gDistrictId: row.gDistrictId,
      code: row.code,
      name: row.name,
      iStateId: row.iStateId,
      isActive: row.isActive ?? true,
    },
  });
}

export async function createInsurerCity(prisma: PrismaService, row: any) {
  return await prisma.insurerCity.create({
    data: {
      gInsurerId: row.gInsurerId,
      gCityId: row.gCityId,
      code: row.code,
      name: row.name,
      iDistrictId: row.iDistrictId,
      isActive: row.isActive ?? true,
    },
  });
}

export async function createInsurerPinCode(prisma: PrismaService, row: any) {
  return await prisma.insurerPinCode.create({
    data: {
      gInsurerId: row.gInsurerId,
      gPincodeId: row.gPincodeId,
      code: row.code,
      pinCode: row.pinCode,
      iCityId: row.iCityId,
      isActive: row.isActive ?? true,
    },
  });
}

export async function createInsurerRTO(prisma: PrismaService, row: any) {

  return await prisma.insurerRto.create({
    data: {
      gInsurerId: row.gInsurerId,
      mRtoId: row.mRtoId,
      code: row.code,
      rtoCode: row.rtoCode,
      rtoName: row.rtoName,
      iRtoRegionId: row.iRtoRegionId,
      iRtoZoneId: row.iRtoZoneId,
      iCityId: row.iCityId,
      isActive: row.isActive,
    },
  });
}

export async function createInsurerAddon(prisma: PrismaService, validationService: InsurerValidationService, row: any) {
  await validationService.verifyInsurer(row.iplInsurerId);

  await validationService.verifyAddon(row.iplAddonId);
  return prisma.insurerAddon.create({
    data: {
      gInsurerId: row.iplInsurerId,
      gAddonId: row.gAddonId,
      name: row.name,
      code: row.code,
      isActive: row.isActive ?? true,
    },
  });
}

export async function createInsurerDiscount(
  prisma: PrismaService,
  row: any
) {

  const discount = await prisma.insurerDiscount.create({
    data: {
      gInsurerId: row.gInsurerId,
      gDiscountId: row.gDiscountId,
      name: row.name,
      code: row.code,
      isActive: row.isActive ?? true,
      createdBy :"user0001"
    },
  });

  if (row.internalProductId || row.internalPolicyTypeId) {
    await prisma.insurerDiscountMap.create({
      data: {
        iDiscountId: discount.id,
        gProductId: row.gProductId ?? "", 
        gPolicyTypeId: row.gPolicyTypeId ?? "",
        createdBy : row.createdBy ?? "user001"
      },
    });
  }

  return discount;
}

