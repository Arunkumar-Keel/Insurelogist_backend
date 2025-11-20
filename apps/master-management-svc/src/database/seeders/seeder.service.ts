import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as path from 'path';
import { SEEDER_MAP } from '@app/shared';
import { readExcel } from '@app/shared/database/seeders/excel-reader.util';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import type { Logger } from 'pino';
import { GeneralKeyValueCategory } from '../../general-master/general-key-value-category/interface/general-key-value-category.interface';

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
  console.log(module,"module")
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
    if (!row.pincode || !row.cityId) {
      this.logger.warn(`Skipping pincode row — missing pincode/cityId: ${JSON.stringify(row)}`);
      return false;
    }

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
// async createAddon(row: any): Promise<boolean> {
//   if (!row.name || !row.productId || !row.policyTypeId) {
//     this.logger.warn(`Skipping addon row — missing name/productId/policyTypeId: ${JSON.stringify(row)}`);
//     return false;
//   }

//   // Check for duplicate addon
//   const existingAddon = await this.repo.findFirst('generalAddon', {
//     name: row.name.trim(),
//     isDeleted: false,
//   });

//   if (existingAddon) {
//     this.logger.warn(`Duplicate addon skipped → ${row.name}`);
//     return false;
//   }

//   // Validate product
//   const product = await this.repo.findFirst('generalKeyValueStore', {
//     id: row.productId,
//     isDeleted: false,
//   });

//   if (!product) {
//     this.logger.warn(`Skipping addon → product not found: ${row.productId}`);
//     return false;
//   }

//   // Validate policyType
//   const policyType = await this.repo.findFirst('generalKeyValueStore', {
//     id: row.policyTypeId,
//     isDeleted: false,
//   });

//   if (!policyType) {
//     this.logger.warn(`Skipping addon → policyType not found: ${row.policyTypeId}`);
//     return false;
//   }

//   // Create addon
//   const addon = await this.repo.create('generalAddon', {
//     name: row.name.trim(),
//     description: row.description?.trim() ?? null,
//     autoApply: row.autoApply ?? false,
//     mandatory: row.mandatory ?? false,
//     isActive: row.isActive ?? true,
//     createdBy: 'system',
//   });

//   // Map addon to product and policy type
//   await this.repo.create('generalProductAddonMap', {
//     productId: product.id,
//     addonId: addon.id,
//     policyTypeId: policyType.id,
//   });

//   this.logger.info(`Addon created → ${row.name}`);
//   return true;
// }


}
