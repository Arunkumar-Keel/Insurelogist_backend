import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { RpcException } from '@nestjs/microservices';
import { EntityConfig, ForeignKeyConfig } from '@app/shared/interfaces/configs-handler.interface';

export interface BulkUploadOptions {
  checkForeignKey: (fkConfig: ForeignKeyConfig, values: any[]) => Promise<Set<any>>;
  runHandler?: (handler: string, row: any) => Promise<void>;
  defaultInsert?: (table: string, rows: any[]) => Promise<any>;
  upsertOnDuplicate?: boolean; // optional: insert or update
}

export interface BulkUploadError {
  row: number;
  message: string;
  data: any;
  errorType: 'validation' | 'foreign_key' | 'handler' | 'database';
}

export interface BulkUploadResult {
  success: boolean;
  insertedCount: number;
  failedCount: number;
  errors: BulkUploadError[];
}

export class BulkUploadEngine {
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

  private getNestedValue(obj: Record<string, any>, path: string) {
    return path.split('.').reduce((o, k) => (o ? o[k] : undefined), obj);
  }

  private parseFile(fileBuffer: Buffer, filename: string): any[] {
    try {
      if (filename.endsWith('.csv')) {
        const parseResult = Papa.parse(fileBuffer.toString(), { 
          header: true,
          skipEmptyLines: true,
          transformHeader: (header) => header.trim()
        });
        
        if (parseResult.errors.length > 0) {
          const errorMessages = parseResult.errors
            .map(e => `Row ${e.row}: ${e.message}`)
            .join('; ');
          throw new RpcException(`CSV parsing errors: ${errorMessages}`);
        }
        
        return parseResult.data;
      } else if (filename.endsWith('.xlsx') || filename.endsWith('.xls')) {
        const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
        if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
          throw new RpcException('Excel file has no sheets');
        }
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        return XLSX.utils.sheet_to_json(sheet);
      } else {
       throw new RpcException('Only CSV or Excel files are supported');
      }
    } catch (error) {
      throw new RpcException({
        message: 'File parsing failed',
        details: error instanceof Error ? error.message : 'Unknown parsing error'
      });
    }
  }

  private validateRequiredFields(
    rows: any[],
    requiredFields: string[]
  ): BulkUploadError[] {
    const errors: BulkUploadError[] = [];

    for (const [i, row] of rows.entries()) {
      for (const field of requiredFields) {
        const value = this.getNestedValue(row, field);
        if (value === undefined || value === null || value === '') {
          errors.push({
            row: i + 1,
            message: `Missing required field: ${field}`,
            data: row,
            errorType: 'validation'
          });
        }
      }
    }

    return errors;
  }

  private async validateForeignKeys(
    rows: any[],
    foreignKeys: Record<string, ForeignKeyConfig>,
    checkForeignKey: (fkConfig: ForeignKeyConfig, values: any[]) => Promise<Set<any>>
  ): Promise<BulkUploadError[]> {
    const errors: BulkUploadError[] = [];

    for (const [fkField, fkConfig] of Object.entries(foreignKeys)) {
      const uniqueValues = [
        ...new Set(rows.map((r) => this.getNestedValue(r, fkField)).filter(v => v !== undefined && v !== null))
      ];

      if (uniqueValues.length === 0) continue;

      let validSet: Set<any>;
      try {
        validSet = await checkForeignKey(fkConfig, uniqueValues);
      } catch (error) {
        throw new RpcException({
          message: 'Foreign key validation failed',
          details: error instanceof Error ? error.message : 'Unknown error'
        });
      }

      for (const [i, row] of rows.entries()) {
        const value = this.getNestedValue(row, fkField);
        if (value !== undefined && value !== null && !validSet.has(value)) {
          errors.push({
            row: i + 1,
            message: `Foreign key violation: ${fkField}=${value} not found in ${fkConfig.table}.${fkConfig.field}`,
            data: row,
            errorType: 'foreign_key'
          });
        }
      }
    }

    return errors;
  }

  private parseHandlerError(err: any): string {
    // Handle Prisma unique constraint errors
    if (err?.code === 'P2002' && err?.meta?.target) {
      return `Unique constraint failed on fields: (${err.meta.target.join(', ')})`;
    }
    
    // Handle Prisma foreign key errors
    if (err?.code === 'P2003') {
      return `Foreign key constraint failed: ${err?.meta?.field_name || 'unknown field'}`;
    }
    if (err?.message) return err.message;
    return 'Unknown error occurred';
  }

  async process(
    entity: string,
    fileBuffer: Buffer,
    filename: string,
    config: Record<string, EntityConfig & { handler?: string }>,
    options: BulkUploadOptions
  ): Promise<BulkUploadResult> {
    // Validate inputs
    if (!fileBuffer || fileBuffer.length === 0) {
      throw new RpcException('No file uploaded or file is empty');
    }

    if (!filename) {
      throw new RpcException('Filename is required');
    }

    const entityConfig = config[entity];
    if (!entityConfig) {
      throw new RpcException(`Unsupported entity: ${entity}`);
    }

    // Parse file
    let rows = this.parseFile(fileBuffer, filename).map(this.convertFlatToNested);

    if (!rows || rows.length === 0) {
      throw new RpcException('File is empty or contains no valid data');
    }

    // Required fields validation
    const validationErrors = this.validateRequiredFields(rows, entityConfig.requiredFields);
    
    // Foreign key validation
    let fkErrors: BulkUploadError[] = [];
    if (entityConfig.foreignKeys && options.checkForeignKey) {
      fkErrors = await this.validateForeignKeys(rows, entityConfig.foreignKeys, options.checkForeignKey);
    }

    const allErrors = [...validationErrors, ...fkErrors];
    if (allErrors.length > 0) {
      return {
        success: false,
        insertedCount: 0,
        failedCount: allErrors.length,
        errors: allErrors
      };
    }

    // Process rows with handler or default insert
    const results: BulkUploadResult = {
      success: true,
      insertedCount: 0,
      failedCount: 0,
      errors: []
    };

    if (entityConfig.handler && options.runHandler) {
      // Process with custom handler
      for (const [i, row] of rows.entries()) {
        try {
          await options.runHandler(entityConfig.handler, row);
          results.insertedCount++;
        } catch (err: any) {
          const message = this.parseHandlerError(err);
          results.failedCount++;
          results.errors.push({
            row: i + 1,
            message,
            data: row,
            errorType: 'handler'
          });
          // Continue processing remaining rows if upsertOnDuplicate is true
          if (!options.upsertOnDuplicate) break;
        }
      }
      results.success = results.failedCount === 0;
      return results;
    }

    if (options.defaultInsert) {
      try {
        const inserted = await options.defaultInsert(entityConfig.table, rows);
        results.insertedCount = inserted?.count || rows.length;
        return results;
      } catch (err: any) {
        throw new RpcException({
          message: `Bulk insert failed for table ${entityConfig.table}`,
          details: err instanceof Error ? err.message : 'Unknown error'
        });
      }
    }

    throw new RpcException(`No insertion strategy provided for entity: ${entity}`);
  }
}
