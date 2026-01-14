import { Module } from '@nestjs/common';
import { SchemaDependencyService } from './schema-dependency.service';
import { SchemaDependencyController } from './schema-dependency.controller';
import { PrismaService } from '../prisma-service/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [SchemaDependencyController],
  providers: [SchemaDependencyService,PrismaService],
})
export class SchemaDependencyModule {}
