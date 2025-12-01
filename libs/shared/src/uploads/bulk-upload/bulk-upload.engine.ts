import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { RpcException } from '@nestjs/microservices';
import { EntityConfig, ForeignKeyConfig } from '@app/shared/interfaces/configs-handler.interface';
import { ResponseFactory } from '@app/shared/factories/response.factory';

export interface BulkUploadOptions {
  checkForeignKey: (fkConfig: ForeignKeyConfig, values: any[]) => Promise<Set<any>>;
  runHandler?: (handler: string, row: any) => Promise<void>;
  defaultInsert?: (table: string, rows: any[]) => Promise<any>;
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
          throw new Error(`CSV parsing errors: ${errorMessages}`);
        }
        
        return parseResult.data;
      } else if (filename.endsWith('.xlsx') || filename.endsWith('.xls')) {
        const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
        if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
          throw new Error('Excel file has no sheets');
        }
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        return XLSX.utils.sheet_to_json(sheet);
      } else {
        throw new Error('Only CSV or Excel files are supported');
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

    try {
      for (const [fkField, fkConfig] of Object.entries(foreignKeys)) {
        const uniqueValues = [
          ...new Set(rows.map((r) => this.getNestedValue(r, fkField)).filter(v => v !== undefined && v !== null))
        ];

        if (uniqueValues.length === 0) continue;

        let validSet: Set<any>;
        try {
          validSet = await checkForeignKey(fkConfig, uniqueValues);
        } catch (error) {
          throw new Error(
            `Failed to validate foreign key ${fkField}: ${error instanceof Error ? error.message : 'Unknown error'}`
          );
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
    } catch (error) {
      throw new RpcException({
        message: 'Foreign key validation failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }

    return errors;
  }

private parseHandlerError(err: any): string {
  if (err instanceof RpcException) {
    const error = err.getError();
    if (typeof error === 'string') {
      return error;
    }
    if (typeof error === 'object' && error !== null) {
      if ('message' in error) {
        return (error as any).message;
      }
    }
    return err.message || 'Handler error occurred';
  }
  
  // Handle Prisma unique constraint errors
  if (err?.code === 'P2002' && err?.meta?.target) {
    return `Unique constraint failed on fields: (${err.meta.target.join(', ')})`;
  }
  
  // Handle Prisma foreign key errors
  if (err?.code === 'P2003') {
    return `Foreign key constraint failed: ${err?.meta?.field_name || 'unknown field'}`;
  }
  
  // Generic error handling
  if (err?.message) {
    return err.message;
  }
  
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
      throw new RpcException(`Unsupported entity: ${entity}. Available entities: ${Object.keys(config).join(', ')}`);
    }

    // Parse file
    let rows = this.parseFile(fileBuffer, filename);

    if (!rows || rows.length === 0) {
      throw new RpcException('File is empty or contains no valid data');
    }

    // Convert flat keys to nested objects
    rows = rows.map(this.convertFlatToNested);

    // Validate required fields
    const validationErrors = this.validateRequiredFields(rows, entityConfig.requiredFields);
    if (validationErrors.length > 0) {
      throw new RpcException({
        message: `Validation failed for ${validationErrors.length} row(s)`,
        details: validationErrors
      });
    }

    // Validate foreign keys
    if (entityConfig.foreignKeys && options.checkForeignKey) {
      const fkErrors = await this.validateForeignKeys(
        rows,
        entityConfig.foreignKeys,
        options.checkForeignKey
      );
      
      if (fkErrors.length > 0) {
        throw new RpcException({
          message: `Foreign key validation failed for ${fkErrors.length} row(s)`,
          details: fkErrors
        });
      }
    }

    // Process with custom handler
    if (entityConfig.handler && options.runHandler) {
      return await this.processWithHandler(entity, rows, entityConfig.handler, options.runHandler);
    }

    // Default insert
    if (options.defaultInsert) {
      return await this.processWithDefaultInsert(entityConfig.table, rows, options.defaultInsert);
    }

    throw ResponseFactory.badRequest('No insertion strategy provided for entity: ' + entity);
  }

  private async processWithHandler(
    entity: string,
    rows: any[],
    handlerName: string,
    runHandler: (handler: string, row: any) => Promise<void>
  ): Promise<BulkUploadResult> {
    // ALL-OR-NOTHING: Collect all errors first, don't insert anything
    const errors: BulkUploadError[] = [];

    for (const [i, row] of rows.entries()) {
      try {
        await runHandler(handlerName, row);
      } catch (err: any) {
        const errorMsg = this.parseHandlerError(err);
        errors.push({
          row: i + 1,
          message: errorMsg,
          data: row,
          errorType: 'handler'
        });
        console.error(`Row ${i + 1} failed:`, errorMsg);
        
        // STOP IMMEDIATELY on first error - don't process remaining rows
        // This prevents partial insertions
        break;
      }
    }

    // If ANY row failed, throw exception - this should trigger transaction rollback
    if (errors.length > 0) {
      throw new RpcException({
        message: `Bulk upload failed: ${errors.length} row(s) had errors. Transaction rolled back.`,
        errors: errors.map(e => ({
          row: e.row,
          message: e.message,
          errorType: e.errorType
        }))
      });
    }

    // All rows succeeded
    return {
      success: true,
      insertedCount: rows.length,
      failedCount: 0,
      errors: []
    };
  }

  private async processWithDefaultInsert(
    table: string,
    rows: any[],
    defaultInsert: (table: string, rows: any[]) => Promise<any>
  ): Promise<BulkUploadResult> {
    try {
      const result = await defaultInsert(table, rows);
      return {
        success: true,
        insertedCount: result?.count || rows.length,
        failedCount: 0,
        errors: []
      };
    } catch (error) {
      throw new RpcException({
        message: `Bulk insert failed for table ${table}`,
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
}
