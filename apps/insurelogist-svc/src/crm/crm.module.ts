import { Module } from '@nestjs/common';
import { KeyValueCategoryModule } from './key-value-category/key-value-category.module';
import { PrismaService } from '../prisma-service/prisma.service';
import { AppConfigModule } from '@app/config';
import { AppLoggerModule } from '@app/shared/logger';
import { KeyValueStoreModule } from './key-value-store/key-value-store.module';
import { LeadModule } from './lead/lead.module';

@Module({
  imports: [KeyValueCategoryModule, KeyValueStoreModule,AppConfigModule,AppLoggerModule, LeadModule],
  providers: [PrismaService],
})
export class CrmModule {}
