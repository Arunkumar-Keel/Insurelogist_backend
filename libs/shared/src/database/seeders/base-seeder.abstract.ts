import { Logger } from '@nestjs/common';
import { ISeeder, SeederOptions, SeederResult } from '../../interfaces/base-seeder.interface';



export abstract class BaseSeeder<TData = any> implements ISeeder {
  protected abstract entityName: string;
  protected logger: Logger;

  constructor() {
    this.logger = new Logger(this.constructor.name);
  }

  protected abstract getData(): TData[] | Promise<TData[]>;
  protected abstract exists(item: TData): Promise<boolean>;
  protected abstract create(item: TData): Promise<void>;
  protected abstract update?(item: TData): Promise<void>;
  protected abstract deleteAll?(): Promise<void>;

  async seed(options: SeederOptions = {}): Promise<SeederResult> {
    const {
      skipExisting = true,
      batchSize = 100,
      verbose = true,
    } = options;

    try {
      this.log('Starting seed...', verbose);
      const data = await this.getData();
      
      let created = 0;
      let skipped = 0;
      let updated = 0;
      let failed = 0;

      // Process in batches
      for (let i = 0; i < data.length; i += batchSize) {
        const batch = data.slice(i, i + batchSize);
        
        for (const item of batch) {
          try {
            const itemExists = await this.exists(item);

            if (itemExists) {
              if (skipExisting) {
                skipped++;
                if (verbose) {
                  this.log(`⊘ Skipped existing item`, verbose);
                }
              } else if (this.update) {
                await this.update(item);
                updated++;
                if (verbose) {
                  this.log(`↻ Updated item`, verbose);
                }
              }
            } else {
              await this.create(item);
              created++;
              if (verbose) {
                this.log(`Created item`, verbose);
              }
            }
          } catch (error) {
            failed++;
            this.logError(`Failed to process item`, error);
          }
        }

        if (verbose && data.length > batchSize) {
          this.logger.log(
            `Batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(data.length / batchSize)}: ` +
            `Created ${created}, Skipped ${skipped}, Updated ${updated}, Failed ${failed}`
          );
        }
      }

      const result: SeederResult = { created, skipped, updated, failed };
      this.log(
        `Seed completed: Created ${created}, Skipped ${skipped}, Updated ${updated}, Failed ${failed}`,
        verbose
      );

      return result;
    } catch (error) {
      this.logError('Seed failed', error);
      throw error;
    }
  }

  async rollback(): Promise<void> {
    try {
      this.log('Starting rollback...');
      
      if (this.deleteAll) {
        await this.deleteAll();
        this.log('Rollback completed successfully');
      } else {
        this.log('Rollback not implemented for this seeder');
      }
    } catch (error) {
      this.logError('Rollback failed', error);
      throw error;
    }
  }

  protected log(message: string, verbose: boolean = true): void {
    if (verbose) {
      this.logger.log(message);
    }
  }

  protected logError(message: string, error?: any): void {
    this.logger.error(message, error?.stack || error);
  }
}
