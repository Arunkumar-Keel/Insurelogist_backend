import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as path from 'path';
import { SEEDER_MAP } from '@app/shared';
import { readExcel } from '@app/shared/database/seeders/excel-reader.util';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import type { Logger } from 'pino';

@Injectable()
export class SeederService {
   @Inject('LOGGER') private readonly logger: Logger
  private readonly repo: RepositoryService;

  constructor(private prisma: PrismaService) {
    this.repo = new RepositoryService(prisma);
  }

  /**
   * Run a seeder module (countries, states, etc.)
   */
 async run(module: string) {
  const config = SEEDER_MAP.master[module];
  if (!config) throw new Error(`No config found for ${module}`);

  const rows = readExcel(path.resolve(__dirname, '../excels', config.file));

  let inserted = 0, skipped = 0;

  for (const row of rows) {
    try {
      let success;

      if (config.handler) {
        success = await (this as any)[config.handler](row);
      } else {
        success = await this.genericInsert(config.table, row);
      }

      success ? inserted++ : skipped++;
    } catch (err) {
      this.logger.error(`Seeder error → ${module}`, err);
      skipped++;
    }
  }

  return { inserted, skipped };
}

async genericInsert(table: string, row: any): Promise<boolean> {
  // Normalize strings
  const data: any = {};
  for (const key of Object.keys(row)) {
    const val = row[key];
    data[key] = typeof val === 'string' ? val.trim() : val;
  }

  // Auto remove empty columns
  Object.keys(data).forEach((k) => {
    if (data[k] === '' || data[k] === null || data[k] === undefined) {
      delete data[k];
    }
  });

  // If row becomes empty, skip
  if (Object.keys(data).length === 0) return false;

  // Duplicate check based on entire row
  const existing = await this.repo.findFirst(table, {
    ...data,
    isDeleted: false
  });

  if (existing) return false;

  // Auto-fill metadata
  data.isActive = true;
  data.createdBy = 'system';

  await this.repo.create(table, data);
  return true;
}



  

  /**
   * Create a pincode from Excel row
   */
  async createPincode(row: any): Promise<boolean> {
    const city = (await this.repo.findFirst('generalCity', {
      id: row.cityId,
      isDeleted: false,
    })) as { id: string; name?: string };

    if (!city) {
      this.logger.warn(`Skipping pincode → city not found: ${row.pincode}`);
      return false;
    }
    const pincodeValue = String(row.pincode).trim();
    const existingPincode = await this.repo.findFirst('generalPincode', {
      cityId: row.cityId,
      isDeleted: false,
      pincode: pincodeValue,
    });

    if (existingPincode) {
      this.logger.warn(`Duplicate pincode skipped → ${row.pincode} in city ${city.name}`);
      return false;
    }

    await this.repo.create('generalPincode', {
      id:row.id,
      cityId: row.cityId,
      pincode: pincodeValue,
      isActive: true,
      createdBy: 'system',
    });

    return true;
  }

  

/**
 * Create a KeyValue Category from Excel row
 */
async createKeyValueCategory(row: any): Promise<boolean> {
  try {
    const existing = await this.repo.findFirst(
      'generalKeyValueCategory',
      {
        OR: [
          { categoryName: row.categoryName },
          { code: row.code }
        ],
        isDeleted: false,
      }
    );

    if (existing) {
      console.log(`SKIPPED → Already exists: ${row.categoryName} / ${row.code}`);
      return false;  // skip storing
    }
   const newCategory = await this.repo.create(
  'generalKeyValueCategory',
  {
    id: row.id,
    categoryName: row.categoryName?.trim(),
    code: row.code,
    description: row.description,
    isActive: true,
    createdBy: 'system',
  }
) as { id: string };

    console.log("NEW CATEGORY CREATED:", newCategory.id);

    if (row.parentCategoryId) {
      console.log(row.parentCategoryId, "→ creating relation");

      await this.repo.create(
        'generalCategoryRelation',
        {
          childCategoryId: newCategory.id,
          parentCategoryId: row.parentCategoryId,
          isActive: true,
          createdBy: 'system',
        }
      );

      console.log("RELATION STORED SUCCESSFULLY");
    }

    return true;

  } catch (error) {
    console.log("ERROR:", error);
    return false;
  }
}







/**
 * Create an addon from Excel row
 */
async createAddon(row: any): Promise<boolean> {
  if (!row.name || !row.productId || !row.policyTypeId) {
    this.logger.warn(`Skipping addon row — missing name/productId/policyTypeId: ${JSON.stringify(row)}`);
    return false;
  }

  // Check for duplicate addon
  const existingAddon = await this.repo.findFirst('generalAddon', {
    name: row.name.trim(),
    isDeleted: false,
  });

  if (existingAddon) {
    this.logger.warn(`Duplicate addon skipped → ${row.name}`);
    return false;
  }

  // Validate product
  const product = await this.repo.findFirst('generalKeyValueStore', {
    id: row.productId,
    isDeleted: false,
  });

  if (!product) {
    this.logger.warn(`Skipping addon → product not found: ${row.productId}`);
    return false;
  }

  // Validate policyType
  const policyType = await this.repo.findFirst('generalKeyValueStore', {
    id: row.policyTypeId,
    isDeleted: false,
  });

  if (!policyType) {
    this.logger.warn(`Skipping addon → policyType not found: ${row.policyTypeId}`);
    return false;
  }

  // Create addon
  const addon = await this.repo.create('generalAddon', {
    id:row.id,
    name: row.name.trim(),
    description: row.description?.trim() ?? null,
    autoApply: row.autoApply ?? false,
    mandatory: row.mandatory ?? false,
    isActive: row.isActive ?? true,
    createdBy: 'system',
  })as {id:string}

  // Map addon to product and policy type
  await this.repo.create('generalProductAddonMap', {
    productId: product.id,
    addonId: addon.id,
    policyTypeId: policyType.id,
  });

  this.logger.info(`Addon created → ${row.name}`);
  return true;
}

async createCoverage(row: any): Promise<boolean> {
 if (!row.name || !row.coverageTypeId || !row.productId || !row.policyTypeId) {
  this.logger.warn(`Skipping coverage row — missing required field(s): ${JSON.stringify(row)}`);
  return false;
}
  const existingCoverage = await this.repo.findFirst('generalCoverage', {
    name: row.name.trim(),
    isDeleted: false,
  });

  if (existingCoverage) {
    this.logger.warn(`Duplicate coverage skipped → ${row.name}`);
    return false;
  }

  // Validate coverageType
  const coverageTypeResult = await this.repo.findFirst('generalKeyValueStore', {
    keyName: row.coverageTypeKey,
    isDeleted: false,
  });

  if (!coverageTypeResult || !('id' in coverageTypeResult)) {
    this.logger.warn(`Skipping coverage → coverageType not found: ${row.coverageTypeKey}`);
    return false;
  }

  const coverageType = coverageTypeResult as { id: string };

  // Validate product
  const productResult = await this.repo.findFirst('generalKeyValueStore', {
    keyName: row.productKey,
    isDeleted: false,
  });

  if (!productResult || !('id' in productResult)) {
    this.logger.warn(`Skipping coverage → product not found: ${row.productKey}`);
    return false;
  }

  const product = productResult as { id: string };

  // Validate policyType
  const policyTypeResult = await this.repo.findFirst('generalKeyValueStore', {
    keyName: row.policyTypeKey,
    isDeleted: false,
  });

  if (!policyTypeResult || !('id' in policyTypeResult)) {
    this.logger.warn(`Skipping coverage → policyType not found: ${row.policyTypeKey}`);
    return false;
  }

  const policyType = policyTypeResult as { id: string };

  // Create coverage
  const newCoverage = await this.repo.create('generalCoverage', {
    id: row.id,
    name: row.name.trim(),
    description: row.description?.trim() ?? null,
    autoApply: row.autoApply ?? false,
    mandatory: row.mandatory ?? false,
    coverageTypeId: coverageType.id,
    isActive: row.isActive ?? true,
    createdBy: 'system',
  }) as { id: string };

  // Map coverage to product and policyType
  await this.repo.create('generalProductCoverageMap', {
    coverageId: newCoverage.id,
    productId: product.id,
    policyTypeId: policyType.id,
  });

  this.logger.info(`Coverage created → ${row.name}`);
  return true;
}

async createDiscount(row: any): Promise<boolean> {
  if (!row.name) {
    this.logger.warn(`Skipping discount row — missing name: ${JSON.stringify(row)}`);
    return false;
  }

  // Check for duplicate discount
  const existingDiscount = await this.repo.findFirst('generalDiscount', {
    name: row.name.trim(),
    isDeleted: false,
  });

  if (existingDiscount) {
    this.logger.warn(`Duplicate discount skipped → ${row.name}`);
    return false;
  }

  let product: { id: string } | null = null;
  let policyType: { id: string } | null = null;

  // Validate product and policyType if provided
  if (row.productId) {
    [product, policyType] = await Promise.all([
      this.repo.findFirst('generalKeyValueStore', {
        id: row.productId,
        isDeleted: false,
      }) as Promise<{ id: string } | null>,
      this.repo.findFirst('generalKeyValueStore', {
        id: row.policyTypeId,
        isDeleted: false,
      }) as Promise<{ id: string } | null>,
    ]);
    if (!product) {
      this.logger.warn(`Skipping discount → product not found: ${row.productId}`);
      return false;
    }

    if (!policyType) {
      this.logger.warn(`Skipping discount → policyType not found: ${row.policyTypeId}`);
      return false;
    }
  }

  // Create discount
  const discount = await this.repo.create('generalDiscount', {
    id: row.id,
    name: row.name.trim(),
    description: row.description?.trim() ?? null,
    maxLimit: row.maxLimit ?? null,
    autoApply: row.autoApply ?? false,
    mandatory: row.mandatory ?? false,
    isActive: row.isActive ?? true,
    createdBy: 'system',
  }) as { id: string };

  // Map discount to product and policyType if provided
  if (product && policyType) {
    await this.repo.create('generalProductDiscountMap', {
      productId: product.id,
      discountId: discount.id,
      policyTypeId: policyType.id,
    });
  }

  this.logger.info(`Discount created → ${row.name}`);
  return true;
}

async createMotorKeyValueCategory(row: any): Promise<boolean> {
  try {
    const existing = await this.repo.findFirst(
      'motorKeyValueCategory',
      {
        OR: [
          { categoryName: row.categoryName },
          { code: row.code }
        ],
        isDeleted: false,
      }
    );

    if (existing) {
      console.log(`SKIPPED → Already exists: ${row.categoryName} / ${row.code}`);
      return false;  // skip storing
    }
   const newCategory = await this.repo.create(
  'motorKeyValueCategory',
  {
    id: row.id,
    categoryName: row.categoryName?.trim(),
    code: row.code,
    description: row.description,
    isActive: true,
    createdBy: 'system',
  }
) as { id: string };

    console.log("NEW CATEGORY CREATED:", newCategory.id);

    if (row.parentCategoryId) {
      console.log(row.parentCategoryId, "→ creating relation");

      await this.repo.create(
        'motorCategoryRelation',
        {
          childCategoryId: newCategory.id,
          parentCategoryId: row.parentCategoryId,
          isActive: true,
          createdBy: 'system',
        }
      );

      console.log("RELATION STORED SUCCESSFULLY");
    }

    return true;

  } catch (error) {
    console.log("ERROR:", error);
    return false;
  }
}


async createBankBranch(row: any): Promise<boolean> {
  try {
    /** ---------------------------------------------------
     * 1️⃣ Validate required fields
     * ---------------------------------------------------- */
    if (!row.bankId || !row.name || !row.pincodeId || !row.cityId) {
      this.logger.warn(`SKIPPED → Missing required fields: ${JSON.stringify(row)}`);
      return false;
    }

    /** ---------------------------------------------------
     * 2️⃣ Check duplicate branch
     * ---------------------------------------------------- */
    const existingBranch = await this.repo.findFirst('generalBankBranch', {
      bankId: row.bankId,
      name: row.name,
      code: row.code ?? '',
      isDeleted: false,
    });

    if (existingBranch) {
      this.logger.warn(`SKIPPED → Branch already exists: ${row.name}`);
      return false;
    }

    /** ---------------------------------------------------
     * 3️⃣ Create Bank Branch
     * ---------------------------------------------------- */
    const branch = await this.repo.create('generalBankBranch', {
      id: row.id,
      bankId: row.bankId,
      name: row.name.trim(),
      code: row.code || '',
      isActive: true,
      createdBy: 'system',
    }) as { id: string };

    /** ---------------------------------------------------
     * 4️⃣ Create Address for Branch
     * ---------------------------------------------------- */
    const address = await this.repo.create('generalAddress', {
      addressLine1: row.addressLine1,
      addressLine2: row.addressLine2 || null,
      landmark: row.landmark || null,
      pincodeId: row.pincodeId,
      cityId: row.cityId,
      latitude: row.latitude || null,
      longitude: row.longitude || null,
      createdBy: 'system',
    }) as { id: string };

    /** ---------------------------------------------------
     * 5️⃣ Get or Create EntityType → 'Branch'
     * ---------------------------------------------------- */
    let entityType = await this.repo.findFirst('generalEntityType', {
      name: 'Branch',
      isDeleted: false,
    });

    let entityTypeId: string;

    if (!entityType) {
      const created = await this.repo.create('generalEntityType', {
        name: 'Branch',
        description: 'Branch entity',
        isActive: true,
        createdBy: 'system',
      }) as { id: string };

      entityTypeId = created.id;
    } else {
      entityTypeId = (entityType as any).id; // avoid TS complaints
    }

    /** ---------------------------------------------------
     * 6️⃣ Create Address Mapping
     * ---------------------------------------------------- */
    await this.repo.create('generalAddressMapping', {
      addressId: address.id,
      entityId: branch.id,
      entityTypeId,
      createdBy: 'system',
    });

    /** ---------------------------------------------------
     * 7️⃣ Create Contacts (if provided)
     * ---------------------------------------------------- */
    if (row.contactsJson) {
      const contacts = JSON.parse(row.contactsJson).map((c: any) => ({
        entityTypeId,
        entityId: branch.id,
        value: c.value,
        contactType: c.contactType || 'OTHER',
        primary: c.primary || false,
        isActive: true,
        createdBy: 'system',
      }));

      if (contacts.length > 0) {
        await this.repo.createMany('generalContact', contacts);
      }
    }

    this.logger.info(`Branch Created → ${row.name}`);
    return true;
  } catch (error) {
    console.error("Branch creation FAILED:", row, error);
    throw error;
  }
}


}
