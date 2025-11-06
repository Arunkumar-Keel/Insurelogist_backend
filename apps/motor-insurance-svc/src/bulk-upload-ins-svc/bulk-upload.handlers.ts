import { ResponseFactory } from "@app/shared";
import { HandlerContext } from "./handlers.types";

export async function createInsurerCountry(ctx: HandlerContext, row: any) {
  await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetGeneralCountry',
    { id: row.gCountryId },
    'General Country',
  );

  return ctx.prisma.insurerCountry.create({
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

export async function createInsurerState(ctx: HandlerContext, row: any) {
  await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetGeneralDistrict',
    { id: row.gDistrictId },
    'General State',
  );

  const isInsureCountryExists = await ctx.prisma.insurerCountry.findUnique({
    where: { id: row.iCountryId, isDeleted: false }
  });
  
  if (!isInsureCountryExists) {
    throw ResponseFactory.notFound(`insurer country not found : ${row.iCountryId}`);
  }

  return await ctx.prisma.insurerState.create({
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

export async function createInsurerDistrict(ctx: HandlerContext, row: any) {
  await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetGeneralState',
    { id: row.gStateId },
    'General State',
  );
  
  const isInsureStateExists = await ctx.prisma.insurerState.findUnique({
    where: { id: row.iStateId, isDeleted: false }
  });
  
  if (!isInsureStateExists) {
    throw ResponseFactory.notFound(`insurer state not found : ${row.iStateId}`);
  }

  return await ctx.prisma.insurerDistrict.create({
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

export async function createInsurerCity(ctx: HandlerContext, row: any) {
  await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetGeneralCity',
    { id: row.gCityId },
    'General City',
  );
  
  const isDistrictExists = await ctx.prisma.insurerDistrict.findUnique({
    where: { id: row.iDistrictId }
  });
  
  if (!isDistrictExists) {
    throw ResponseFactory.notFound(`insurer district not found in the given row : ${row.iDistrictId}`);
  }
  
  return await ctx.prisma.insurerCity.create({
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

export async function createInsurerPinCode(ctx: HandlerContext, row: any) {
  return await ctx.prisma.insurerPinCode.create({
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

export async function createInsurerRTO(ctx: HandlerContext, row: any) {
  return await ctx.prisma.insurerRto.create({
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

export async function createInsurerAddon(ctx: HandlerContext, row: any) {
  await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetGeneralAddons',
    { id: row.gAddonId },
    'General Addon',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetGeneralKeyValueStore',
    { id: row.gProductId },
    'General product',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetGeneralKeyValueStore',
    { id: row.gPolicyTypeId },
    'General product type',
  );
  
  const addon = await ctx.prisma.insurerAddon.create({
    data: {
      gInsurerId: row.gInsurerId,
      gAddonId: row.gAddonId,
      name: row.name,
      code: row.code,
      isActive: row.isActive ?? true,
    },
  });
  
  if (row.gProductId || row.gPolicyTypeId) {
    await ctx.prisma.insurerAddonMap.create({
      data: {
        iAddonId: addon.id,
        gProductId: row.gProductId ?? "",
        gPolicyTypeId: row.gPolicyTypeId ?? "",
        createdBy: row.createdBy ?? "user001"
      },
    });
  }
  
  return addon;
}

export async function createInsurerCoverage(ctx: HandlerContext, row: any) {
  await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetGeneralCoverage',
    { id: row.gCoverageId },
    'General coverage',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetGeneralKeyValueStore',
    { id: row.gCoverageTypeId },
    'General product type',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetGeneralKeyValueStore',
    { id: row.gProductId },
    'General product type',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetGeneralKeyValueStore',
    { id: row.gPolicyTypeId },
    'General policy type',
  );
  
  const coverage = await ctx.prisma.insurerCoverage.create({
    data: {
      gInsurerId: row.gInsurerId,
      gCoverageId: row.gCoverageId,
      name: row.name,
      code: row.code,
      isActive: row.isActive ?? true,
      gCoverageTypeId: row.gCoverageTypeId
    },
  });
  
  if (row.gProductId || row.gPolicyTypeId) {
    await ctx.prisma.insurerCoverageMap.create({
      data: {
        iCoverageId: coverage.id,
        gProductId: row.gProductId ?? "",
        gPolicyTypeId: row.gPolicyTypeId ?? "",
        createdBy: row.createdBy ?? "user001"
      },
    });
  }
  
  return coverage;
}

export async function createInsurerDiscount(ctx: HandlerContext, row: any) {
  await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetGeneralDiscount',
    { id: row.gDiscountId },
    'General Discount',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetGeneralKeyValueStore',
    { id: row.gProductId },
    'General product',
  );

  const discount = await ctx.prisma.insurerDiscount.create({
    data: {
      gInsurerId: row.gInsurerId,
      gDiscountId: row.gDiscountId,
      name: row.name,
      code: row.code,
      isActive: row.isActive ?? true,
      createdBy: "user0001"
    },
  });

  if (row.gProductId || row.gPolicyTypeId) {
    await ctx.prisma.insurerDiscountMap.create({
      data: {
        iDiscountId: discount.id,
        gProductId: row.gProductId ?? "",
        gPolicyTypeId: row.gPolicyTypeId ?? "",
        createdBy: row.createdBy ?? "user001"
      },
    });
  }

  return discount;
}

export async function createInsurerBank(ctx: HandlerContext, row: any) {
  await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetGeneralBank',
    { id: row.gBankId },
    'General bank',
  );
  const bank = await ctx.prisma.insurerBank.create({
    data: {
      gInsurerId: row.gInsurerId,
      gBankId: row.gBankId,
      code: row.code,
      name: row.name,
    },
  })
  return bank;
}
export async function createInsurerBankBranch(ctx: HandlerContext, row: any) {
  await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetBranch',
    { id: row.gBankBranchId },
    'General bank branch',
  );
  const isIBankIdExists = await ctx.prisma.insurerBank.findUnique({
  where : {id: row.iBankId}
  })
  if(!isIBankIdExists){
    throw ResponseFactory.notFound(`insurer bank id not found : ${row.iBankId}`)
  }
  const bank = await ctx.prisma.insurerBankBranch.create({
    data: {
      gInsurerId: row.gInsurerId,
      gBankBranchId: row.gBankId,
      code: row.code,
      name: row.name,
      branchCode: row.branchCode,
      iBankId: row.iBankId
    },
  })
  return bank;
}

export async function createVehBodyStyle(ctx: HandlerContext, row: any) {
  await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetBodyStyle',
    { id: row.mBodyStyleId },
    'Motor Body Style',
  );
  const isIBodyTypeIdExists = await ctx.prisma.insurerBodyType.findUnique({
  where : {id: row.iBodyTypeId}
  })
  if(!isIBodyTypeIdExists){
    throw ResponseFactory.notFound(`insurer body type id not found : ${row.iBodyTypeId}`)
  }
  const bank = await ctx.prisma.insurerBodyStyle.create({
    data: {
      gInsurerId: row.gInsurerId,
      mBodyStyleId: row.mBodyStyleId,
      code: row.code,
      name: row.name,
      iBodyTypeId: row.iBodyTypeId
    },
  })
  return bank;
}

export async function createInsurerBodyType(ctx: HandlerContext, row: any) {
  await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetBodyType',
    { id: row.mBodyTypeId },
    'Motor Body Type',
  );

  const bank = await ctx.prisma.insurerBodyType.create({
    data: {
      gInsurerId: row.gInsurerId,
      mBodyTypeId: row.mBodyTypeId,
      code: row.code,
      name: row.name,
    },
  })
  return bank;
}

export async function createInsurerFinancer(ctx: HandlerContext, row: any) {
  await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetGeneralFinancerListMaster',
    { id: row.gFinancerId },
    'General Financer',
  );

  const bank = await ctx.prisma.insurerFinancer.create({
    data: {
      gInsurerId: row.gInsurerId,
      gFinancerId: row.gFinancerId,
      code: row.code,
      name: row.name,
    },
  })
  return bank;
}
export async function createInsurerPrevInsurer(ctx: HandlerContext, row: any) {
  await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );

  const prevInsurerMaster = await ctx.prisma.insurerPreviousInsurer.create({
    data: {
      gInsurerId: row.gInsurerId,
      gPrevInsId: row.gPrevInsId,
      code: row.code,
      prevInsurerName: row.prevInsurerName,
      businessType : row.businessType
    },
  })
  return prevInsurerMaster;
}