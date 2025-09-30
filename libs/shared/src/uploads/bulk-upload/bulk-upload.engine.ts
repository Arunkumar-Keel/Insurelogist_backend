import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { BadRequestException } from '@nestjs/common';
import { EntityConfig, ForeignKeyConfig } from '@app/shared/interfaces/configs-handler.interface';

export interface BulkUploadOptions {
  checkForeignKey: (fkConfig: ForeignKeyConfig, values: any[]) => Promise<Set<any>>;
  runHandler?: (handler: string, row: any) => Promise<void>;
  defaultInsert?: (table: string, rows: any[]) => Promise<any>;
}

export class BulkUploadEngine {
  async process(entity: string, fileBuffer: Buffer, filename: string,
                config: Record<string, EntityConfig & { handler?: string }>,
                options: BulkUploadOptions) {

    if (!fileBuffer) throw new BadRequestException('No file uploaded');

    const entityConfig = config[entity];
    if (!entityConfig) throw new BadRequestException(`Unsupported entity: ${entity}`);

    // 1️⃣ Parse file
    let rows: any[] = [];
    if (filename.endsWith('.csv')) {
      rows = Papa.parse(fileBuffer.toString(), { header: true }).data;
    } else if (filename.endsWith('.xlsx') || filename.endsWith('.xls')) {
      const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      rows = XLSX.utils.sheet_to_json(sheet);
    } else {
      throw new BadRequestException('Only CSV or Excel files are supported');
    }

    // 2️⃣ Validate required fields
    for (const [i, row] of rows.entries()) {
      for (const f of entityConfig.requiredFields) {
        if (!row[f]) {
          throw new BadRequestException(`Row ${i + 1}: Missing required field ${f}`);
        }
      }
    }

    // 3️⃣ Foreign key validation (delegated)
    if (entityConfig.foreignKeys) {
      for (const [fkField, fkConfig] of Object.entries(entityConfig.foreignKeys)) {
        const uniqueValues = [...new Set(rows.map(r => r[fkField]))];
        const validSet = await options.checkForeignKey(fkConfig, uniqueValues);

        for (const value of uniqueValues) {
          if (!validSet.has(value)) {
            throw new BadRequestException(
              `Foreign key violation: ${fkField}=${value} not found in ${fkConfig.table}`,
            );
          }
        }
      }
    }

    // 4️⃣ Custom handler
    if (entityConfig.handler && options.runHandler) {
      let inserted = 0;
      for (const row of rows) {
        try {
          await options.runHandler(entityConfig.handler, row);
          inserted++;
        } catch (err: any) {
          console.error(`Row failed: ${JSON.stringify(row)} -> ${err.message}`);
        }
      }
      return { success: true, count: inserted };
    }

    // 5️⃣ Default insert
    if (options.defaultInsert) {
      return options.defaultInsert(entityConfig.table, rows);
    }

    throw new BadRequestException('No insertion strategy provided');
  }
}
