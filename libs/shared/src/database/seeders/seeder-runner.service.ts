import { ISeeder } from '@app/shared/interfaces/base-seeder.interface';
import { Injectable, Logger } from '@nestjs/common';

export interface SeederConfig {
  name: string;
  seeder: ISeeder;
  enabled?: boolean;
}

@Injectable()
export class SeederRunnerService {
  private readonly logger = new Logger(SeederRunnerService.name);

  async runSeeders(seeders: SeederConfig[]): Promise<void> {
    const enabledSeeders = seeders.filter(s => s.enabled !== false);

    this.logger.log(`\n${'='.repeat(60)}`);
    this.logger.log(`Starting ${enabledSeeders.length} seeder(s)...`);
    this.logger.log(`${'='.repeat(60)}\n`);

    const startTime = Date.now();

    for (const { name, seeder } of enabledSeeders) {
      try {
        this.logger.log(`▶ Running: ${name}`);
        await seeder.seed();
        this.logger.log(`✓ Completed: ${name}\n`);
      } catch (error) {
        this.logger.error(`✗ Failed: ${name}`, error.stack);
        throw error;
      }
    }

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    this.logger.log(`${'='.repeat(60)}`);
    this.logger.log(`All seeders completed successfully in ${duration}s`);
    this.logger.log(`${'='.repeat(60)}\n`);
  }

  async rollbackSeeders(seeders: SeederConfig[]): Promise<void> {
    const enabledSeeders = seeders.filter(s => s.enabled !== false);

    this.logger.log(`\n${'='.repeat(60)}`);
    this.logger.log(`Rolling back ${enabledSeeders.length} seeder(s)...`);
    this.logger.log(`${'='.repeat(60)}\n`);

    // Rollback in reverse order
    for (const { name, seeder } of enabledSeeders.reverse()) {
      try {
        if (seeder.rollback) {
          this.logger.log(`▶ Rolling back: ${name}`);
          await seeder.rollback();
          this.logger.log(`✓ Rolled back: ${name}\n`);
        } else {
          this.logger.warn(`⊘ No rollback for: ${name}\n`);
        }
      } catch (error) {
        this.logger.error(`✗ Failed rollback: ${name}`, error.stack);
        throw error;
      }
    }

    this.logger.log(`${'='.repeat(60)}`);
    this.logger.log('All seeders rolled back successfully');
    this.logger.log(`${'='.repeat(60)}\n`);
  }
}
