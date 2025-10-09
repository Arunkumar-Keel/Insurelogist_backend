import { PrismaService } from "../prisma/prisma.service";

export async function createInsurerCountry(prisma: PrismaService, row: any) {
  
  
  return prisma.insurerCountry.create({
    data: {
      iplInsurerId:row.iplInsurerId,
      iplCountryId:row.iplCountryId,
      insurerCountryId:row.insurerCountryId,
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



