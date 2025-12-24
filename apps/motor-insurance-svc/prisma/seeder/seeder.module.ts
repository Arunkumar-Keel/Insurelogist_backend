import { Module } from '@nestjs/common';
import { PrismaService } from '../../src/prisma/prisma.service';
import { AppLoggerModule } from '@app/shared/logger';
import { MotorInsuranceSeederService } from './seeder.service';

@Module({
  imports:[AppLoggerModule],
  providers: [MotorInsuranceSeederService, PrismaService],
 
})
export class SeedModule {}
