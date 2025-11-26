import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma-service/prisma.service';
import * as path from 'path';
import { SEEDER_MAP } from '@app/shared';
import { readExcel } from '@app/shared/database/seeders/excel-reader.util';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import type { Logger } from 'pino';
import { BaseSeederService } from '@app/shared/database/seeders/base-seeder.service';
import { ApiEngineKeyValueStore } from '../../api-engine-key-value-store/interface/api-engine-key-value-store.interface';

@Injectable()
export class ApiEngineSeederService extends BaseSeederService {

    constructor(prisma: PrismaService) {
        super(new RepositoryService(prisma));
    }

    getSeederConfig() {
        return SEEDER_MAP.apiengine;
    }








    /**
     * Create a KeyValue Category from Excel row
     */
    async createKeyValueCategory(row: any): Promise<boolean> {
        try {
            const existing = await this.repo.findFirst(
                'apiEngineKeyValueCategory',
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
                'apiEngineKeyValueCategory',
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
                    'apiEngineCategoryRelation',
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


    

 async createInsurer(row: any): Promise<boolean> {
  try {

    if (!row.gInsurerId) {
      this.logger.warn(`SKIPPED → Missing gInsurerId: ${JSON.stringify(row)}`);
      return false;
    }

    const existingRegistry = await this.repo.findFirst("insurerRegistry", {
      gInsurerId: row.gInsurerId,
      isDeleted: false,
    }) as any;

    let registry: any;
    let product: any;
    let productEnv: any;

    if (existingRegistry) {
      registry = existingRegistry;

      const existingProduct = await this.repo.findFirst(
        "insurerProductRegistry",
        {
          iRegistryId: registry.id,
          gLobId: row.gLobId,
          gProductId: row.gProductId ,
          gSubProductId: row.gSubProductId ,
          gVehicleCategoryId: row.gVehicleCategoryId ,
          isDeleted: false,
        }
      ) as any; 

     
      if (existingProduct) {

        const existingEnv = await this.repo.findFirst(
          "insurerProductRegistryEnv",
          {
            insurerProductRegistryId: existingProduct.id,
            environmentId: row.environmentId ,
            isDeleted: false,
          }
        ) as any; 

        if (existingEnv) {
          this.logger.warn(
            `SKIPPED → Duplicate Env for insurer product: ${row.gInsurerId}`
          );
          return false;
        }

        product = existingProduct;
      }

      
      else {
        product = await this.repo.create("insurerProductRegistry", {
          id: row.productId,
          iRegistryId: registry.id,
          gLobId: row.gLobId ,
          gProductId: row.gProductId ,
          gSubProductId: row.gSubProductId ,
          gVehicleCategoryId: row.gVehicleCategoryId,
          isActive: row.isActive ?? true,
          createdBy: "system",
        });
      }

     
      productEnv = await this.repo.create("insurerProductRegistryEnv", {
        id: row.envId,
        insurerProductRegistryId: product.id,
        environmentId: row.environmentId ,
        integrationStatusId: row.integrationStatusId ,
        onboardedAt: row.onboardedAt ? new Date(row.onboardedAt) : null,
        notes: row.notes ,
        isActive: row.isActive ?? true,
        createdBy: "system",
      });

      return true;
    }

   
    registry = await this.repo.create("insurerRegistry", {
      id: row.id,
      gInsurerId: row.gInsurerId,
      lastCheckedAt: row.lastCheckedAt ? new Date(row.lastCheckedAt) : null,
      isActive: row.isActive ?? true,
      createdBy: "system",
    });

    product = await this.repo.create("insurerProductRegistry", {
      id: row.productId,
      iRegistryId: registry.id,
      gLobId: row.gLobId,
      gProductId: row.gProductId ,
      gSubProductId: row.gSubProductId ,
      gVehicleCategoryId: row.gVehicleCategoryId ,
      isActive: row.isActive ?? true,
      createdBy: "system",
    });

    productEnv = await this.repo.create("insurerProductRegistryEnv", {
      id: row.envId,
      insurerProductRegistryId: product.id,
      environmentId: row.environmentId ,
      integrationStatusId: row.integrationStatusId ,
      onboardedAt: row.onboardedAt ? new Date(row.onboardedAt) : null,
      notes: row.notes,
      isActive: row.isActive ?? true,
      createdBy: "system",
    });

    return true;
  } catch (error) {
    console.error("FAILED → createInsurer:", row, error);
    return false;
  }
}







}
