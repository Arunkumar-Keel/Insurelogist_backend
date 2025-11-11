import { Module } from '@nestjs/common';
import { MotorKeyValueCategoryService } from './motor-key-value-category.service';
import { MotorKeyValueCategoryController } from './motor-key-value-category.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [MotorKeyValueCategoryController],
  providers: [MotorKeyValueCategoryService,PrismaService],
})
export class MotorKeyValueCategoryModule {}
