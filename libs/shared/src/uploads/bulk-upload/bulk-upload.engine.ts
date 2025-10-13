import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { BadRequestException } from '@nestjs/common';
import { EntityConfig, ForeignKeyConfig } from '@app/shared/interfaces/configs-handler.interface';
import { RpcException } from '@nestjs/microservices';

export interface BulkUploadOptions {
  checkForeignKey: (fkConfig: ForeignKeyConfig, values: any[]) => Promise<Set<any>>;
  runHandler?: (handler: string, row: any) => Promise<void>;
  defaultInsert?: (table: string, rows: any[]) => Promise<any>;
}

export class BulkUploadEngine {

  //Convert flat dot-notation keys into nested objects
  private convertFlatToNested(row: Record<string, any>): Record<string, any> {
    const result: Record<string, any> = {};
    for (const key in row) {
      const value = row[key];
      const parts = key.split('.');
      let current = result;
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (i === parts.length - 1) {
          current[part] = value;
        } else {
          if (!current[part]) current[part] = {};
          current = current[part];
        }
      }
    }
    return result;
  }

  // Get nested value from object using dot-notation
  private getNestedValue(obj: Record<string, any>, path: string) {
    return path.split('.').reduce((o, k) => (o ? o[k] : undefined), obj);
  }

  async process(
    entity: string,
    fileBuffer: Buffer,
    filename: string,
    config: Record<string, EntityConfig & { handler?: string }>,
    options: BulkUploadOptions
  ) {
    if (!fileBuffer) throw new RpcException('No file uploaded');

    const entityConfig = config[entity];
    if (!entityConfig) throw new RpcException(`Unsupported entity: ${entity}`);

    // Parse file
    let rows: any[] = [];
    if (filename.endsWith('.csv')) {
      rows = Papa.parse(fileBuffer.toString(), { header: true }).data;
    } else if (filename.endsWith('.xlsx') || filename.endsWith('.xls')) {
      const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      rows = XLSX.utils.sheet_to_json(sheet);
    } else {
      throw new RpcException('Only CSV or Excel files are supported');
    }

    //Convert flat keys to nested objects
    rows = rows.map(this.convertFlatToNested);

    //Validate required fields (supports nested)
    for (const [i, row] of rows.entries()) {
      for (const f of entityConfig.requiredFields) {
        const value = this.getNestedValue(row, f);
        if (value === undefined || value === null || value === '') {
          throw new RpcException(`Row ${i + 1}: Missing required field ${f}`);
        }
      }
    }

    // Foreign key validation (supports nested fields)
    if (entityConfig.foreignKeys && options.checkForeignKey) {
      for (const [fkField, fkConfig] of Object.entries(entityConfig.foreignKeys)) {
        const uniqueValues = [
          ...new Set(
            rows.map((r) => this.getNestedValue(r, fkField))
          ),
        ];
        const validSet = await options.checkForeignKey(fkConfig, uniqueValues);

        for (const value of uniqueValues) {
          if (!validSet.has(value)) {
            throw new RpcException(
              `Foreign key violation: ${fkField}=${value} not found in ${fkConfig.table}`,
            );
          }
        }
      }
    }

    // Custom handler
if (entityConfig.handler && options.runHandler) {
  let inserted = 0;
  const errors: any[] = [];

  for (const [i, row] of rows.entries()) {
    try {
      await options.runHandler(entityConfig.handler, row);
      inserted++;
    } catch (err: any) {
 const errorMsg = err?.meta?.target
        ? `Unique constraint failed on fields: (${err.meta.target.join(',')})`
        : err?.message || 'Unknown error';
        
        errors.push({
        row: i + 1,
        message: errorMsg,
        data: row,
      });
      console.error(`Row ${i + 1} failed: ${errorMsg}`);
    }
  }

  if (inserted === 0) {
    // If all failed, throw RPC error
    throw new RpcException({
      message: `All rows failed during ${entity} upload`,
      details: errors,
    });
  }

  return {
    success: errors.length === 0,
    insertedCount: inserted,
    failedCount: errors.length,
    errors,
  };
}


    //Default insert
    if (options.defaultInsert) {
      return options.defaultInsert(entityConfig.table, rows);
    }

    throw new BadRequestException('No insertion strategy provided');
  }
}
