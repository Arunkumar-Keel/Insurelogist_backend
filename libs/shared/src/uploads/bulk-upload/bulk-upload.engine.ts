import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { EntityConfig, ForeignKeyConfig } from '@app/shared/interfaces/configs-handler.interface';

export interface BulkUploadOptions {
  checkForeignKey: (fkConfig: ForeignKeyConfig, values: any[]) => Promise<Set<any>>;
  runHandler?: (handler: string, row: any) => Promise<void>;
  defaultInsert?: (table: string, rows: any[]) => Promise<any>;
  batchSize?: number;
  continueOnError?: boolean;
  maxConcurrent?: number;
}

export interface BulkUploadError {
  row: number;
  message: string;
  data: any;
  errorType: 'validation' | 'foreign_key' | 'handler' | 'database' | 'parsing';
  details?: any;
}

export interface BulkUploadResult {
  success: boolean;
  insertedCount: number;
  failedCount: number;
  errors: BulkUploadError[];
  processingTime: number;
  totalRows: number;
}

export interface ValidationResult {
  isValid: boolean;
  errors: BulkUploadError[];
}

export class BulkUploadEngine {
  private readonly DEFAULT_BATCH_SIZE = 500;
  private readonly DEFAULT_MAX_CONCURRENT = 5;

  /**
   * Convert flat dot-notation keys to nested objects
   * Example: { "user.name": "John" } -> { user: { name: "John" } }
   */
  private convertFlatToNested(row: Record<string, any>): Record<string, any> {
    const result: Record<string, any> = {};
    
    for (const [key, value] of Object.entries(row)) {
      const parts = key.split('.');
      let current = result;
      
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (i === parts.length - 1) {
          current[part] = value;
        } else {
          if (!current[part] || typeof current[part] !== 'object') {
            current[part] = {};
          }
          current = current[part];
        }
      }
    }
    
    return result;
  }

  /**
   * Get nested value from object using dot notation path
   */
  private getNestedValue(obj: Record<string, any>, path: string): any {
    return path.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), obj);
  }

  /**
   * Set nested value in object using dot notation path
   */
  private setNestedValue(obj: Record<string, any>, path: string, value: any): void {
    const parts = path.split('.');
    let current = obj;
    
    for (let i = 0; i < parts.length - 1; i++) {
      if (!current[parts[i]]) {
        current[parts[i]] = {};
      }
      current = current[parts[i]];
    }
    
    current[parts[parts.length - 1]] = value;
  }

  /**
   * Parse CSV/Excel file to array of objects
   */
  private parseFile(fileBuffer: Buffer, filename: string): any[] {
    const startTime = Date.now();
    
    try {
      if (filename.endsWith('.csv')) {
        return this.parseCSV(fileBuffer);
      } else if (filename.endsWith('.xlsx') || filename.endsWith('.xls')) {
        return this.parseExcel(fileBuffer);
      } else {
        throw new Error('Unsupported file format. Only CSV, XLSX, and XLS files are supported');
      }
    } catch (error) {
      throw new Error(`File parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      console.log(`File parsing took ${Date.now() - startTime}ms`);
    }
  }

  /**
   * Parse CSV file with robust error handling
   */
  private parseCSV(fileBuffer: Buffer): any[] {
    const parseResult = Papa.parse(fileBuffer.toString('utf-8'), {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim(),
      dynamicTyping: true,
      delimitersToGuess: [',', '\t', '|', ';'],
    });

    if (parseResult.errors.length > 0) {
      const criticalErrors = parseResult.errors.filter(e => e.type === 'Quotes' || e.type === 'FieldMismatch');
      
      if (criticalErrors.length > 0) {
        const errorMessages = criticalErrors
          .slice(0, 5)
          .map(e => `Row ${e.row !== undefined ? e.row + 1 : 'unknown'}: ${e.message}`)
          .join('; ');
        
        throw new Error(`CSV parsing errors: ${errorMessages}${criticalErrors.length > 5 ? ` and ${criticalErrors.length - 5} more` : ''}`);
      }
    }

    return parseResult.data.filter(row => Object.keys(row).length > 0);
  }

  /**
   * Parse Excel file
   */
  private parseExcel(fileBuffer: Buffer): any[] {
    const workbook = XLSX.read(fileBuffer, { 
      type: 'buffer',
      cellDates: true,
      cellNF: false,
      cellText: false 
    });

    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error('Excel file has no sheets');
    }

    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(sheet, {
      raw: false,
      defval: null,
      blankrows: false
    });

    if (!data || data.length === 0) {
      throw new Error('Excel sheet is empty');
    }

    return data;
  }

  /**
 * Sanitize and trim string values, and clean keys
 */
private sanitizeRow(row: any): any {
  const sanitized: any = {};
  
  for (const [key, value] of Object.entries(row)) {
    // Clean the key: remove \r, \n, and trim whitespace
    const cleanKey = key.trim().replace(/\r/g, '').replace(/\n/g, '');
    
    if (typeof value === 'string') {
      sanitized[cleanKey] = value.trim();
    } else if (value === null || value === undefined || value === '') {
      sanitized[cleanKey] = null;
    } else {
      sanitized[cleanKey] = value;
    }
  }
  
  return sanitized;
}
  /**
   * Validate required fields
   */
  private validateRequiredFields(
    rows: any[],
    requiredFields: string[]
  ): BulkUploadError[] {
    const errors: BulkUploadError[] = [];

    for (const [i, row] of rows.entries()) {
      const missingFields: string[] = [];
      
      for (const field of requiredFields) {
        const value = this.getNestedValue(row, field);
        
        if (value === undefined || value === null || value === '') {
          missingFields.push(field);
        }
      }

      if (missingFields.length > 0) {
        errors.push({
          row: i + 2, // +2 for header and 0-indexing
          message: `Missing required fields: ${missingFields.join(', ')}`,
          data: row,
          errorType: 'validation',
          details: { missingFields }
        });
      }
    }

    return errors;
  }

  /**
   * Validate foreign keys in batches
   */
  private async validateForeignKeys(
    rows: any[],
    foreignKeys: Record<string, ForeignKeyConfig>,
    checkForeignKey: (fkConfig: ForeignKeyConfig, values: any[]) => Promise<Set<any>>
  ): Promise<BulkUploadError[]> {
    const errors: BulkUploadError[] = [];

    for (const [fkField, fkConfig] of Object.entries(foreignKeys)) {
      const uniqueValues = [
        ...new Set(
          rows
            .map(r => this.getNestedValue(r, fkField))
            .filter(v => v !== undefined && v !== null && v !== '')
        )
      ];

      if (uniqueValues.length === 0) continue;

      try {
        const validSet = await checkForeignKey(fkConfig, uniqueValues);
        
        for (const [i, row] of rows.entries()) {
          const value = this.getNestedValue(row, fkField);
          
          if (value !== undefined && value !== null && value !== '' && !validSet.has(value)) {
            errors.push({
              row: i + 2,
              message: `Foreign key violation: ${fkField}="${value}" not found in ${fkConfig.table}.${fkConfig.field}`,
              data: row,
              errorType: 'foreign_key',
              details: {
                field: fkField,
                value,
                table: fkConfig.table,
                column: fkConfig.field
              }
            });
          }
        }
      } catch (error) {
        throw new Error(
          `Foreign key validation failed for ${fkField}: ${error instanceof Error ? error.message : 'Unknown error'}`
        );
      }
    }

    return errors;
  }

  /**
   * Parse handler errors for user-friendly messages
   */
  private parseHandlerError(err: any, rowIndex: number): BulkUploadError {
    let message = 'Unknown error occurred';
    let details: any = {};

    // Prisma unique constraint violation
    if (err?.code === 'P2002' && err?.meta?.target) {
      message = `Duplicate entry: ${err.meta.target.join(', ')} already exists`;
      details = { constraintFields: err.meta.target };
    }
    // Prisma foreign key constraint
    else if (err?.code === 'P2003') {
      message = `Foreign key constraint failed: ${err?.meta?.field_name || 'unknown field'}`;
      details = { field: err?.meta?.field_name };
    }
    // Prisma not found
    else if (err?.code === 'P2025') {
      message = err?.meta?.cause || 'Record not found';
    }
    // Custom application errors
    else if (err?.message) {
      message = err.message;
    }

    return {
      row: rowIndex + 2,
      message,
      data: {},
      errorType: 'handler',
      details
    };
  }

  /**
   * Process rows in batches with concurrency control
   */
  private async processBatch(
    rows: any[],
    handlerName: string,
    runHandler: (handler: string, row: any) => Promise<void>,
    continueOnError: boolean
  ): Promise<{ successCount: number; errors: BulkUploadError[] }> {
    let successCount = 0;
    const errors: BulkUploadError[] = [];

    for (const [i, row] of rows.entries()) {
      try {
        await runHandler(handlerName, row);
        successCount++;
      } catch (err: any) {
        const error = this.parseHandlerError(err, i);
        errors.push(error);

        if (!continueOnError) {
          throw new Error(`Batch processing failed at row ${i + 2}: ${error.message}`);
        }
      }
    }

    return { successCount, errors };
  }

  /**
   * Split array into chunks
   */
  private chunkArray<T>(array: T[], chunkSize: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += chunkSize) {
      chunks.push(array.slice(i, i + chunkSize));
    }
    return chunks;
  }

  /**
   * Main processing method
   */
  async process(
    entity: string,
    fileBuffer: Buffer,
    filename: string,
    config: Record<string, EntityConfig & { handler?: string }>,
    options: BulkUploadOptions
  ): Promise<BulkUploadResult> {
    const startTime = Date.now();
    
    // Input validation
    if (!fileBuffer || fileBuffer.length === 0) {
      throw new Error('No file uploaded or file is empty');
    }

    if (!filename) {
      throw new Error('Filename is required');
    }

    if (!entity || entity.trim() === '') {
      throw new Error('Entity is required');
    }

    const entityConfig = config[entity];
    if (!entityConfig) {
      throw new Error(`Unsupported entity: ${entity}. Available entities: ${Object.keys(config).join(', ')}`);
    }

    // Set defaults
    const batchSize = options.batchSize || this.DEFAULT_BATCH_SIZE;
    const continueOnError = options.continueOnError ?? false;
    const maxConcurrent = options.maxConcurrent || this.DEFAULT_MAX_CONCURRENT;

    console.log(`[BulkUpload] Starting for entity: ${entity}, file: ${filename}`);

    // Step 1: Parse file
    let rawRows: any[];
    try {
      rawRows = this.parseFile(fileBuffer, filename);
    } catch (error) {
      throw new Error(`File parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    if (!rawRows || rawRows.length === 0) {
      throw new Error('File is empty or contains no valid data');
    }

    console.log(`[BulkUpload] Parsed ${rawRows.length} rows`);

    // Step 2: Sanitize and convert to nested structure
    const rows = rawRows
      .map(r => this.sanitizeRow(r))
      .map(r => this.convertFlatToNested(r));

    // Step 3: Validate required fields
    console.log(`[BulkUpload] Validating required fields...`);
    const validationErrors = this.validateRequiredFields(rows, entityConfig.requiredFields);

    if (validationErrors.length > 0) {
      console.log(`[BulkUpload] Found ${validationErrors.length} validation errors`);
      return {
        success: false,
        insertedCount: 0,
        failedCount: validationErrors.length,
        errors: validationErrors,
        processingTime: Date.now() - startTime,
        totalRows: rows.length
      };
    }

    // Step 4: Validate foreign keys
    let fkErrors: BulkUploadError[] = [];
    if (entityConfig.foreignKeys && options.checkForeignKey) {
      console.log(`[BulkUpload] Validating foreign keys...`);
      try {
        fkErrors = await this.validateForeignKeys(rows, entityConfig.foreignKeys, options.checkForeignKey);
      } catch (error) {
        throw new Error(`Foreign key validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }

      if (fkErrors.length > 0) {
        console.log(`[BulkUpload] Found ${fkErrors.length} foreign key errors`);
        return {
          success: false,
          insertedCount: 0,
          failedCount: fkErrors.length,
          errors: fkErrors,
          processingTime: Date.now() - startTime,
          totalRows: rows.length
        };
      }
    }

    // Step 5: Process data
    const result: BulkUploadResult = {
      success: true,
      insertedCount: 0,
      failedCount: 0,
      errors: [],
      processingTime: 0,
      totalRows: rows.length
    };

    // Handler-based processing (for complex logic)
    if (entityConfig.handler && options.runHandler) {
      console.log(`[BulkUpload] Processing ${rows.length} rows with handler: ${entityConfig.handler}`);
      
      const batches = this.chunkArray(rows, batchSize);
      console.log(`[BulkUpload] Split into ${batches.length} batches of ${batchSize} rows`);

      for (let i = 0; i < batches.length; i++) {
        const batch = batches[i];
        console.log(`[BulkUpload] Processing batch ${i + 1}/${batches.length}`);

        try {
          const batchResult = await this.processBatch(
            batch,
            entityConfig.handler,
            options.runHandler,
            continueOnError
          );

          result.insertedCount += batchResult.successCount;
          result.failedCount += batchResult.errors.length;
          result.errors.push(...batchResult.errors);

          console.log(
            `[BulkUpload] Batch ${i + 1} completed: ${batchResult.successCount} success, ${batchResult.errors.length} failed`
          );
        } catch (error) {
          console.error(`[BulkUpload] Batch ${i + 1} failed:`, error);
          throw error;
        }
      }

      result.success = result.failedCount === 0;
    }
    // Direct insert (for simple cases)
    else if (options.defaultInsert) {
      console.log(`[BulkUpload] Performing direct insert for ${rows.length} rows`);
      
      try {
        const insertResult = await options.defaultInsert(entityConfig.table, rows);
        result.insertedCount = insertResult?.count || rows.length;
      } catch (error) {
        throw new Error(`Direct insert failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    } else {
      throw new Error(`No insertion strategy provided for entity: ${entity}`);
    }

    result.processingTime = Date.now() - startTime;
    
    console.log(
      `[BulkUpload] Completed in ${result.processingTime}ms: ` +
      `${result.insertedCount} inserted, ${result.failedCount} failed`
    );

    return result;
  }
}
