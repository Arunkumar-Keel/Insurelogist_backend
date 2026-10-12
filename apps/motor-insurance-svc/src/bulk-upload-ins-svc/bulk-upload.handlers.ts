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
   await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );
  await ctx.grpcValidator.verify(
    'masters',
    'GetRTO',
    { id: row.mRtoId },
    'motor rto',
  );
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
      isActive: row.isActive ?? true,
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
        gSubProductId: row.gSubProductId ?? null,
        iPlanVariantId: row.iPlanVariantId ?? null,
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

  return await ctx.prisma.insurerBank.create({
    data: {
      gInsurerId: row.gInsurerId,
      gBankId: row.gBankId,
      code: row.code,
      name: row.name,
      isActive: row.isActive ?? true,
    },
  });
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
  const branch = await ctx.prisma.insurerBankBranch.create({
    data: {
      gInsurerId: row.gInsurerId,
      gBankBranchId: row.gBankBranchId,
      code: row.code,
      name: row.name,
      branchCode: row.branchCode ?? null,
      iBankId: row.iBankId
    },
  })
  return branch;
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
  const create = await ctx.prisma.insurerBodyStyle.create({
    data: {
      gInsurerId: row.gInsurerId,
      mBodyStyleId: row.mBodyStyleId,
      code: row.code,
      name: row.name,
      iBodyTypeId: row.iBodyTypeId
    },
  })
  return create;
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

  const create = await ctx.prisma.insurerBodyType.create({
    data: {
      gInsurerId: row.gInsurerId,
      mBodyTypeId: row.mBodyTypeId,
      code: row.code,
      name: row.name,
    },
  })
  return create;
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

  const createFinancer = await ctx.prisma.insurerFinancer.create({
    data: {
      gInsurerId: row.gInsurerId,
      gFinancerId: row.gFinancerId,
      code: row.code,
      name: row.name,
    },
  })
  return createFinancer;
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

export async function createInsurerKVCategory(ctx: HandlerContext, row: any) {
  await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );
  
  return await ctx.prisma.$transaction(async (tx) => {
    const createCateg = await tx.insurerKeyValueCategory.create({
      data: {
        gInsurerId: row.gInsurerId,
        categoryName: row.categoryName,
        code: row.code,
        description: row.description,
        isActive: row.isActive ?? true,
        createdBy: row.createdBy ?? "user001"
      },
    });
    
    if (row.parentCategoryId && row.parentCategoryId !== "") {
      if (createCateg.id === row.parentCategoryId) {
     throw  ResponseFactory.badRequest("Parent and child category cannot be the same");
      }
      
      const reverseRelation = await tx.insurerCategoryRelation.findFirst({
        where: {
          childCategoryId: row.parentCategoryId,
          parentCategoryId: createCateg.id,
        },
      });
      
      if (reverseRelation) {
        throw  ResponseFactory.conflict(
          `Circular relationship detected: Category ${row.parentCategoryId} is already a child of category ${createCateg.id}`
        );
      }
      
      await tx.insurerCategoryRelation.create({
        data: {
          childCategoryId: createCateg.id,
          parentCategoryId: row.parentCategoryId,
          createdBy: row.createdBy ?? "user001"
        },
      });
    }
    
    return createCateg;
  });
}
export async function createInsurerKVStore(ctx: HandlerContext, row: any) {
  await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );

  return await ctx.prisma.$transaction(async (tx) => {
    const category = await tx.insurerKeyValueCategory.findUnique({
      where: { id: row.categoryId },
    });

    if (!category) {
     throw ResponseFactory.notFound(`Category with id ${row.categoryId} not found`);
    }

    if (category.gInsurerId !== row.gInsurerId) {
   throw ResponseFactory.badRequest(
        `Category ${row.categoryId} does not belong to insurer ${row.gInsurerId}`
      );
    }

    // Validation 3: Check for duplicate code (considering isDeleted = false)
    const existingByCode = await tx.insurerKeyValueStore.findFirst({
      where: {
        gInsurerId: row.gInsurerId,
        categoryId: row.categoryId,
        code: row.code,
        isDeleted: false,
      },
    });

    if (existingByCode) {
    throw  ResponseFactory.conflict(
        `Key value store with code '${row.code}' already exists for this insurer and category`
      );
    }

    // Validation 4: Check for duplicate keyName (considering isDeleted = false)
    const existingByKeyName = await tx.insurerKeyValueStore.findFirst({
      where: {
        gInsurerId: row.gInsurerId,
        categoryId: row.categoryId,
        keyName: row.keyName,
        isDeleted: false,
      },
    });

    if (existingByKeyName) {
    throw  ResponseFactory.conflict(
        `Key value store with keyName '${row.keyName}' already exists for this insurer and category`
      );
    }

    // Validation 5: Check for duplicate baseKvsId (considering isDeleted = false)
    const existingByBaseKvsId = await tx.insurerKeyValueStore.findFirst({
      where: {
        gInsurerId: row.gInsurerId,
        baseKvsId: row.baseKvsId,
        isDeleted: false,
      },
    });

    if (existingByBaseKvsId) {
     throw ResponseFactory.conflict(
        `Key value store with baseKvsId '${row.baseKvsId}' already exists for this insurer`
      );
    }

    // Validation 6: Validate parentKeyId if provided
    if (row.parentKeyId && row.parentKeyId !== "") {
      const parentKey = await tx.insurerKeyValueStore.findUnique({
        where: { id: row.parentKeyId },
      });

      if (!parentKey) {
     throw  ResponseFactory.notFound(`Parent key with id ${row.parentKeyId} not found`);
      }

      // Ensure parent belongs to the same insurer
      if (parentKey.gInsurerId !== row.gInsurerId) {
       throw ResponseFactory.badRequest(
          `Parent key ${row.parentKeyId} does not belong to insurer ${row.gInsurerId}`
        );
      }

      // Ensure parent belongs to the same category
      if (parentKey.categoryId !== row.categoryId) {
      throw  ResponseFactory.badRequest(
          `Parent key ${row.parentKeyId} does not belong to category ${row.categoryId}`
        );
      }

      // Ensure parent is active
      if (!parentKey.isActive) {
       throw ResponseFactory.badRequest(`Parent key ${row.parentKeyId} is not active`);
      }

      // Ensure parent is not deleted
      if (parentKey.isDeleted) {
      throw  ResponseFactory.badRequest(`Parent key ${row.parentKeyId} is deleted`);
      }
    }

    // Create the key value store
    const createKvs = await tx.insurerKeyValueStore.create({
      data: {
        gInsurerId: row.gInsurerId,
        categoryId: row.categoryId,
        baseKvsId: row.baseKvsId,
        code: row.code,
        keyName: row.keyName,
        parentKeyId: row.parentKeyId || null,
        isActive: row.isActive ?? true,
        createdBy: row.createdBy ?? "user001",
      },
    });

    // Validation 7: Prevent self-referencing (post-creation check)
    if (createKvs.parentKeyId === createKvs.id) {
    throw  ResponseFactory.badRequest("Parent key cannot reference itself");
    }

    // Validation 8: Check for circular relationships
    if (row.parentKeyId && row.parentKeyId !== "") {
      const hasCircular = await checkCircularRelationship(
        tx,
        createKvs.id,
        row.parentKeyId
      );

      if (hasCircular) {
      throw  ResponseFactory.badRequest(
          `Circular relationship detected in the parent-child hierarchy`
        );
      }
    }

    return createKvs;
  });
}

// Helper function to detect circular relationships
async function checkCircularRelationship(
  tx: any,
  childId: string,
  parentId: string,
  visited: Set<string> = new Set()
): Promise<boolean> {
  // If we've already visited this node, we have a cycle
  if (visited.has(parentId)) {
    return true;
  }

  // If parent is the original child, we have a direct circular reference
  if (parentId === childId) {
    return true;
  }

  visited.add(parentId);

  // Get the parent's parent
  const parent = await tx.insurerKeyValueStore.findUnique({
    where: { id: parentId },
    select: { parentKeyId: true },
  });

  // If parent has no parent, no circular relationship
  if (!parent || !parent.parentKeyId) {
    return false;
  }

  // Recursively check the parent's parent
  return await checkCircularRelationship(
    tx,
    childId,
    parent.parentKeyId,
    visited
  );
}

export async function createInsurerModel (ctx: HandlerContext, row: any) {
 await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );
  await ctx.grpcValidator.verify(
   'masters',
    'GetModel',
    { id: row.mModelId },
    'motor model',
  )

 const isIMakeIdExists = await ctx.prisma.insurerMake.findFirst({
    where : {id : row.iMakeId,isDeleted : false}
  })
  if(!isIMakeIdExists){
   throw ResponseFactory.notFound(`iMakeId ${row.iMakeId} not found`)
  }
  const createInsModel = await ctx.prisma.insurerModel.create({
    data: {
      gInsurerId: row.gInsurerId,
      mModelId: row.mModelId,
      code: row.code,
      name: row.name,
      iMakeId: row.iMakeId
    },
  })
  return createInsModel;
}

export async function createInsurerVariant(ctx: HandlerContext, row: any) {
  const [insurer, model, iModel, iFuelType, iBodyType, iBodyStyle] = await Promise.all([
    ctx.grpcValidator.verify(
      'masters',
      'GetInsurer',
      { id: row.gInsurerId },
      'insurer master',
    ),
    ctx.grpcValidator.verify(
      'masters',
      'GetModel',
      { id: row.mModelId },
      'motor model',
    ),
    ctx.prisma.insurerModel.findFirst({
      where: { id: row.iModelId, isDeleted: false },
    }),
    ctx.prisma.insurerKeyValueStore.findFirst({
      where: { id: row.iFuelTypeId, isDeleted: false },
    }),
    ctx.prisma.insurerBodyType.findFirst({
      where: { id: row.iBodyTypeId, isDeleted: false },
    }),
    ctx.prisma.insurerKeyValueStore.findFirst({
      where: { id: row.iBodyStyleId, isDeleted: false },
    }),
  ]);

  if (!iModel) {
    throw ResponseFactory.notFound(`iModelId ${row.iModelId} not found`);
  }
  if (!iFuelType) {
    throw ResponseFactory.notFound(`iFuelTypeId ${row.iFuelTypeId} not found`);
  }
  if (!iBodyType) {
    throw ResponseFactory.notFound(`iBodyTypeId ${row.iBodyTypeId} not found`);
  }
  if (!iBodyStyle) {
    throw ResponseFactory.notFound(`iBodyStyleId ${row.iBodyStyleId} not found`);
  }

  const createInsVariant = await ctx.prisma.insurerVariant.create({
    data: {
      gInsurerId: row.gInsurerId,
      mVariantId: row.mVariantId,
      code: row.code,
      name: row.name,
      iModelId: row.iModelId,
      iFuelTypeId: row.iFuelTypeId,
      iBodyTypeId: row.iBodyTypeId,
      iBodyStyleId: row.iBodyStyleId,
      engineCapacity: row.engineCapacity,
      seatCapacity: row.seatCapacity,
      carryingCapacity: row.carryingCapacity,
      wheels: row.wheels,
      launchYear: row.launchYear,
    },
  });

  return createInsVariant;
}

export async function createInsurerMake(ctx: HandlerContext, row: any) {
  await ctx.grpcValidator.verify(
    'masters',
    'GetInsurer',
    { id: row.gInsurerId },
    'insurer master',
  );
  
  await ctx.grpcValidator.verify(
    'masters',
    'GetMake',
    { id: row.mMakeId },
    'motor make',
  );

  return await ctx.prisma.insurerMake.create({
    data: {
      gInsurerId: row.gInsurerId,
      mMakeId: row.mMakeId,
      code: row.code,
      name: row.name,
      isActive: row.isActive ?? true,
    },
  });
}