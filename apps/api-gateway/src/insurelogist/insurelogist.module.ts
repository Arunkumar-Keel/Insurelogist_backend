import { Module } from "@nestjs/common";
import { KeyValueCategoryModule } from "./crm/key-value-category/key-value-category.module";
import { KeyValueStoreModule } from "./crm/key-value-store/key-value-store.module";
import { LeadModule } from "./crm/lead/lead.module";
import { VerificationModule } from "./verification/verification.module";
import { RcModule } from './rc/rc.module';
import { PageModule } from './page/page.module';

@Module({
  imports: [    
    KeyValueCategoryModule,
    KeyValueStoreModule,
    LeadModule,
    VerificationModule,
    RcModule,
    PageModule,
  ],
})
export class InsurelogistModule {}
