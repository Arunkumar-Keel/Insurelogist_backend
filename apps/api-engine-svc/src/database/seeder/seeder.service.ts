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


    async createKeyValueStore(row: any): Promise<boolean> {
        try {
            const exists = await this.repo.findFirst(
                'apiEngineKeyValueStore',
                {
                    categoryId: row.categoryId,
                    keyName: row.keyName,
                    isDeleted: false,
                }
            );

            if (exists) {
                console.log(`SKIPPED (Key Exists) → ${row.keyName}`);
                return false;
            }

            let parentKeyId: string | null = null;
            let metadata = row.metadata;
            metadata = JSON.parse(metadata);

            if (row.parentKeyName) {
                const parent = await this.repo.findFirst<ApiEngineKeyValueStore>(
                    'apiEngineKeyValueStore',
                    {
                        keyName: row.parentKeyName,
                        categoryId: row.categoryId,
                        isDeleted: false,
                    }
                );


                if (parent) parentKeyId = parent.id;
                else console.log(`WARNING: Parent not found for → ${row.keyName}`);
            }

            await this.repo.create(
                'apiEngineKeyValueStore',
                {
                    id: row.id,
                    categoryId: row.categoryId,
                    keyName: row.keyName,
                    parentKeyId: row.parentKeyId ?? parentKeyId ?? null,
                    metadata: metadata,
                    isActive: true,
                    createdBy: 'system'
                }
            );

            return true;

        } catch (error) {
            console.log("ERROR (KeyValueStore):", error);
            return false;
        }
    }








}
