import { Module } from '@nestjs/common';
import { CityService } from './city.service';
import { CityController } from './city.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [CityController],
  providers: [CityService,PrismaService],
})
export class CityModule {}
