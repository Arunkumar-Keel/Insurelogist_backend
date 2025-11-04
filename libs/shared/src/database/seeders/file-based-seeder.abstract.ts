import * as fs from 'fs/promises';
import * as path from 'path';
import { BaseSeeder } from './base-seeder.abstract';
import { SeederOptions, SeederResult } from '@app/shared/interfaces/base-seeder.interface';

export abstract class FileBasedSeeder<TData = any> extends BaseSeeder<TData> {
  protected abstract getFilePath(): string;
  protected abstract parseRecord(record: any): TData;
  private cachedData: TData[] = [];

  async seed(options: SeederOptions = {}): Promise<SeederResult> {
    await this.loadDataFromFile();
    return await super.seed(options);
  }

  private async loadDataFromFile(): Promise<void> {
    const filePath = this.getFilePath();
    const absolutePath = path.isAbsolute(filePath) 
      ? filePath 
      : path.join(process.cwd(), filePath);
    const ext = path.extname(absolutePath).toLowerCase();

    try {
      const fileContent = await fs.readFile(absolutePath, 'utf-8');

      if (ext === '.json') {
        const jsonData = JSON.parse(fileContent);
        this.cachedData = (Array.isArray(jsonData) ? jsonData : [jsonData])
          .map(this.parseRecord.bind(this));
      } else if (ext === '.csv') {
        // Simple CSV parsing (for production, use a library like 'csv-parse')
        const lines = fileContent.split('\n').filter(line => line.trim());
        const headers = lines[0].split(',');
        
        this.cachedData = lines.slice(1).map(line => {
          const values = line.split(',');
          const record: any = {};
          headers.forEach((header, index) => {
            record[header.trim()] = values[index]?.trim();
          });
          return this.parseRecord(record);
        });
      } else {
        throw new Error(`Unsupported file type: ${ext}. Use .json or .csv files.`);
      }

      this.log(`Loaded ${this.cachedData.length} records from ${path.basename(absolutePath)}`);
    } catch (error) {
      this.logError(`Failed to load data from ${absolutePath}`, error);
      throw error;
    }
  }

  protected getData(): TData[] {
    return this.cachedData;
  }
}